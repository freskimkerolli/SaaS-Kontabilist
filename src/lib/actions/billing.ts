"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getBankTransferDetails } from "@/lib/bank-transfer";
import { requireAdmin, isFirmOwner } from "@/lib/session";
import { requireStripe } from "@/lib/stripe";
import { getAppUrl } from "@/lib/app-url";
import { emailBankTransferInstructions, emailFirmWelcome, emailPlatformOwners } from "@/lib/notify";
import { TRIAL_DAYS } from "@/lib/firm-status";
import {
  getStripePriceId,
  PLAN_LIMITS,
  PLAN_OPTIONS,
  PLAN_STAFF_LIMIT,
  type BillingInterval,
  type Plan,
} from "@/lib/plans";

export type ActionState = { error: string | null };

const PENDING_CHECKOUT_STATUS = "pending_checkout";

async function getAppOrigin() {
  const origin = (await headers()).get("origin");
  if (origin) return origin;
  return getAppUrl();
}

const signupFieldsSchema = z.object({
  firmName: z.string().min(2, "Emri i studios është i detyrueshëm"),
  plan: z.enum(PLAN_OPTIONS as unknown as [string, ...string[]]),
  adminName: z.string().min(2, "Emri është i detyrueshëm"),
  adminEmail: z.string().email("Email i pavlefshëm"),
  adminPassword: z.string().min(6, "Fjalëkalimi duhet të ketë të paktën 6 shkronja"),
});

async function validateSignupFields(formData: FormData) {
  const parsed = signupFieldsSchema.safeParse({
    firmName: formData.get("firmName"),
    plan: formData.get("plan"),
    adminName: formData.get("adminName"),
    adminEmail: formData.get("adminEmail"),
    adminPassword: formData.get("adminPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" } as const;
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.adminEmail },
    select: { firm: { select: { id: true, subscriptionStatus: true } } },
  });
  if (existing?.firm.subscriptionStatus === PENDING_CHECKOUT_STATUS) {
    // Regjistrim i mëparshëm me kartë që s'u pagua kurrë — fshije që të mund të provojë përsëri.
    await prisma.firm.delete({ where: { id: existing.firm.id } });
  } else if (existing) {
    return {
      error: "Ky email përdoret tashmë. Provo të kyçesh, ose përdor një email tjetër.",
    } as const;
  }

  return { error: null, data: parsed.data } as const;
}

export async function startSignup(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = await validateSignupFields(formData);
  if (validated.error !== null) return { error: validated.error };
  const { data } = validated;

  if (!getBankTransferDetails()) {
    return { error: "Transferta bankare nuk është konfiguruar ende. Na kontakto direkt." };
  }

  const plan = data.plan as Plan;
  const passwordHash = await bcrypt.hash(data.adminPassword, 10);

  const firm = await prisma.firm.create({
    data: {
      name: data.firmName,
      contactEmail: data.adminEmail,
      plan,
      clientLimit: PLAN_LIMITS[plan],
      staffLimit: PLAN_STAFF_LIMIT[plan],
      active: false,
      subscriptionStatus: "pending_bank_transfer",
      users: {
        create: {
          name: data.adminName,
          email: data.adminEmail,
          passwordHash,
          role: "ADMIN",
        },
      },
    },
  });

  await emailBankTransferInstructions({ email: data.adminEmail, firmName: data.firmName, firmId: firm.id });
  await emailPlatformOwners(`Regjistrim i ri me transfertë: ${data.firmName}`, [
    `${data.adminName} (${data.adminEmail}) u regjistrua me paketën ${plan} dhe pret konfirmimin e transfertës bankare.`,
    `Referenca e pagesës: ${firm.id}.`,
  ]);

  redirect(`/signup/bank-transfer?firm=${firm.id}`);
}

export async function startStripeCheckout(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = await validateSignupFields(formData);
  if (validated.error !== null) return { error: validated.error };
  const { data } = validated;

  const plan = data.plan as Plan;
  const interval = (formData.get("interval") as BillingInterval | null) ?? "month";
  const priceId = getStripePriceId(plan, interval);
  if (!priceId) {
    return { error: "Kjo paketë nuk mbështet regjistrim vetë-shërbimi ende. Na kontakto direkt." };
  }

  const stripe = requireStripe();
  const passwordHash = await bcrypt.hash(data.adminPassword, 10);

  // Studioja dhe admin-i krijohen që tani, joaktive. Te Stripe dërgohet vetëm firmId — kurrë
  // fjalëkalimi apo hash-i i tij. Webhook-u e aktivizon studion kur pagesa konfirmohet.
  const firm = await prisma.firm.create({
    data: {
      name: data.firmName,
      contactEmail: data.adminEmail,
      plan,
      clientLimit: PLAN_LIMITS[plan],
      staffLimit: PLAN_STAFF_LIMIT[plan],
      active: false,
      subscriptionStatus: PENDING_CHECKOUT_STATUS,
      users: {
        create: {
          name: data.adminName,
          email: data.adminEmail,
          passwordHash,
          role: "ADMIN",
        },
      },
    },
  });

  const origin = await getAppOrigin();
  const metadata = { firmId: firm.id, plan };

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: data.adminEmail,
      client_reference_id: firm.id,
      ...(process.env.STRIPE_AUTOMATIC_TAX === "true" ? { automatic_tax: { enabled: true } } : {}),
      metadata,
      subscription_data: { metadata },
      success_url: `${origin}/welcome?email=${encodeURIComponent(data.adminEmail)}`,
      cancel_url: `${origin}/pricing`,
    });
  } catch (err) {
    await prisma.firm.delete({ where: { id: firm.id } });
    console.error("Stripe checkout session failed", err);
    return { error: "S'u arrit të krijohej sesioni i pagesës. Provo përsëri." };
  }

  if (!session.url) {
    return { error: "S'u arrit të krijohej sesioni i pagesës. Provo përsëri." };
  }

  redirect(session.url);
}

export type ChangePlanState = { error: string | null };

export async function changeSubscriptionPlan(
  plan: Plan,
  interval: BillingInterval
): Promise<ChangePlanState> {
  const admin = await requireAdmin();
  if (!isFirmOwner(admin)) {
    return { error: "Vetëm pronari i studios mund të ndryshojë paketën e faturimit." };
  }

  const firm = await prisma.firm.findUnique({ where: { id: admin.firmId } });
  if (!firm?.stripeSubscriptionId) {
    return {
      error: "Studio jote nuk ka një abonim aktiv me kartë krediti. Kontakto pronarin e platformës.",
    };
  }

  const priceId = getStripePriceId(plan, interval);
  if (!priceId) {
    return { error: "Kjo paketë nuk është e disponueshme ende." };
  }

  const stripe = requireStripe();
  const subscription = await stripe.subscriptions.retrieve(firm.stripeSubscriptionId);
  const itemId = subscription.items.data[0]?.id;
  if (!itemId) {
    return { error: "S'u gjet artikulli i abonimit. Kontakto pronarin e platformës." };
  }

  await stripe.subscriptions.update(firm.stripeSubscriptionId, {
    items: [{ id: itemId, price: priceId }],
    proration_behavior: "always_invoice",
  });

  // Firm.plan përditësohet nga webhook-u customer.subscription.updated, jo këtu — shmang garën mes dy shkrimeve.
  return { error: null };
}

/** Provë falas 14-ditore — pa kartë. Studioja është aktive menjëherë dhe bllokohet kur skadon prova. */
export async function startTrial(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const validated = await validateSignupFields(formData);
  if (validated.error !== null) return { error: validated.error };
  const { data } = validated;

  const plan = data.plan as Plan;
  const passwordHash = await bcrypt.hash(data.adminPassword, 10);
  const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 86_400_000);

  await prisma.firm.create({
    data: {
      name: data.firmName,
      contactEmail: data.adminEmail,
      plan,
      clientLimit: PLAN_LIMITS[plan],
      staffLimit: PLAN_STAFF_LIMIT[plan],
      active: true,
      subscriptionStatus: "trialing",
      trialEndsAt,
      users: {
        create: {
          name: data.adminName,
          email: data.adminEmail,
          passwordHash,
          role: "ADMIN",
        },
      },
    },
  });

  await emailFirmWelcome({
    email: data.adminEmail,
    adminName: data.adminName,
    firmName: data.firmName,
    plan,
    trialEndsAt,
  });
  await emailPlatformOwners(`Provë e re falas: ${data.firmName}`, [
    `${data.adminName} (${data.adminEmail}) filloi provën 14-ditore me paketën ${plan}.`,
  ]);

  redirect(`/login?trial=1`);
}
