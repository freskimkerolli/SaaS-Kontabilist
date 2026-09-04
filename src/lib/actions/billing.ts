"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getBankTransferDetails } from "@/lib/bank-transfer";
import { requireAdmin, isFirmOwner } from "@/lib/session";
import { requireStripe } from "@/lib/stripe";
import {
  getStripePriceId,
  PLAN_LIMITS,
  PLAN_OPTIONS,
  PLAN_STAFF_LIMIT,
  type BillingInterval,
  type Plan,
} from "@/lib/plans";

export type ActionState = { error: string | null };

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

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.adminEmail } });
  if (existing) {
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

  const passwordHash = await bcrypt.hash(data.adminPassword, 10);
  const stripe = requireStripe();
  const origin = (await headers()).get("origin") ?? "";

  const metadata = {
    firmName: data.firmName,
    adminName: data.adminName,
    adminEmail: data.adminEmail,
    passwordHash,
    plan,
  };

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    customer_email: data.adminEmail,
    automatic_tax: { enabled: true },
    metadata,
    subscription_data: { metadata },
    success_url: `${origin}/welcome?email=${encodeURIComponent(data.adminEmail)}`,
    cancel_url: `${origin}/pricing`,
  });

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
