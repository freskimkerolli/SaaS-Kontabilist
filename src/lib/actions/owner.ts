"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { stripe } from "@/lib/stripe";
import { deleteStoredFile } from "@/lib/storage";
import { PLAN_LIMITS, PLAN_OPTIONS, PLAN_STAFF_LIMIT } from "@/lib/plans";
import { emailFirmActivated, emailFirmWelcome } from "@/lib/notify";

export type ActionState = { error: string | null };

const createFirmSchema = z.object({
  firmName: z.string().min(2, "Emri i studios është i detyrueshëm"),
  plan: z.enum(PLAN_OPTIONS as [string, ...string[]]),
  contactEmail: z.string().email().optional().or(z.literal("")),
  adminName: z.string().min(2, "Emri i kontabilistit është i detyrueshëm"),
  adminEmail: z.string().email("Email i pavlefshëm për kyçje"),
  adminPassword: z.string().min(6, "Fjalëkalimi duhet të ketë të paktën 6 shkronja"),
});

export async function createFirm(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireOwner();

  const parsed = createFirmSchema.safeParse({
    firmName: formData.get("firmName"),
    plan: formData.get("plan"),
    contactEmail: formData.get("contactEmail") || "",
    adminName: formData.get("adminName"),
    adminEmail: formData.get("adminEmail"),
    adminPassword: formData.get("adminPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  const existingUser = await prisma.user.findUnique({ where: { email: parsed.data.adminEmail } });
  if (existingUser) {
    return { error: "Ky email kyçjeje përdoret tashmë." };
  }

  const plan = parsed.data.plan as keyof typeof PLAN_LIMITS;
  const passwordHash = await bcrypt.hash(parsed.data.adminPassword, 10);

  const firm = await prisma.firm.create({
    data: {
      name: parsed.data.firmName,
      plan,
      clientLimit: PLAN_LIMITS[plan],
      staffLimit: PLAN_STAFF_LIMIT[plan],
      contactEmail: parsed.data.contactEmail || parsed.data.adminEmail,
      users: {
        create: {
          name: parsed.data.adminName,
          email: parsed.data.adminEmail,
          passwordHash,
          role: "ADMIN",
        },
      },
    },
  });

  await emailFirmWelcome({
    email: parsed.data.adminEmail,
    adminName: parsed.data.adminName,
    firmName: firm.name,
    plan,
  });

  revalidatePath("/owner", "layout");
  redirect(`/owner?created=${firm.id}`);
}

export async function toggleFirmActive(firmId: string, active: boolean) {
  await requireOwner();

  const firm = await prisma.firm.findUnique({
    where: { id: firmId },
    select: { subscriptionStatus: true, stripeSubscriptionId: true },
  });
  if (!firm) return;

  // Aktivizimi manual nga pronari = pagesa u konfirmua jashtë Stripe-it (transfertë, provë e kthyer
  // në klient, etj.). Statusi pritës/provues zëvendësohet që studioja të mos bllokohet nga skadimi.
  const PENDING = ["pending_bank_transfer", "pending_checkout", "trialing", "trial_expired"];
  const confirmsPayment = active && !firm.stripeSubscriptionId && PENDING.includes(firm.subscriptionStatus ?? "");

  await prisma.firm.update({
    where: { id: firmId },
    data: {
      active,
      ...(confirmsPayment
        ? {
            subscriptionStatus: firm.subscriptionStatus === "pending_bank_transfer" ? "bank_transfer" : null,
            trialEndsAt: null,
          }
        : {}),
    },
  });

  if (confirmsPayment) await emailFirmActivated(firmId);
  revalidatePath("/owner", "layout");
}

/** Zgjat periudhën provuese të një studioje (p.sh. kur kërkon më shumë kohë për ta provuar). */
export async function extendTrial(firmId: string, days = 14) {
  await requireOwner();
  const firm = await prisma.firm.findUnique({ where: { id: firmId }, select: { trialEndsAt: true } });
  if (!firm) return;
  const base = firm.trialEndsAt && firm.trialEndsAt > new Date() ? firm.trialEndsAt : new Date();
  await prisma.firm.update({
    where: { id: firmId },
    data: {
      active: true,
      subscriptionStatus: "trialing",
      trialEndsAt: new Date(base.getTime() + days * 86_400_000),
    },
  });
  revalidatePath("/owner", "layout");
}

const updatePlanSchema = z.object({
  plan: z.enum(PLAN_OPTIONS as [string, ...string[]]),
});

export async function updateFirmPlan(firmId: string, formData: FormData) {
  await requireOwner();
  const parsed = updatePlanSchema.safeParse({ plan: formData.get("plan") });
  if (!parsed.success) return;

  const plan = parsed.data.plan as keyof typeof PLAN_LIMITS;
  await prisma.firm.update({
    where: { id: firmId },
    data: { plan, clientLimit: PLAN_LIMITS[plan], staffLimit: PLAN_STAFF_LIMIT[plan] },
  });
  revalidatePath("/owner", "layout");
}

export type DeleteFirmState = { error: string | null };

export async function deleteFirm(firmId: string, confirmName: string): Promise<DeleteFirmState> {
  await requireOwner();

  const firm = await prisma.firm.findUnique({
    where: { id: firmId },
    select: {
      name: true,
      stripeSubscriptionId: true,
      clients: { select: { documents: { select: { fileUrl: true } } } },
    },
  });
  if (!firm) return { error: "Studio nuk u gjet." };
  if (confirmName.trim() !== firm.name) {
    return { error: "Emri i shkruar nuk përputhet me emrin e studios." };
  }

  // Anulo abonimin në Stripe që studioja të mos faturohet më pas fshirjes.
  if (firm.stripeSubscriptionId && stripe) {
    try {
      await stripe.subscriptions.cancel(firm.stripeSubscriptionId);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== "resource_missing") {
        return { error: "S'u arrit të anulohej abonimi në Stripe. Provo përsëri." };
      }
    }
  }

  const fileKeys = firm.clients.flatMap((c) => c.documents.map((d) => d.fileUrl));

  // Cascade fshin përdoruesit, klientët, dokumentet, pagesat, detyrat, mesazhet dhe log-et.
  await prisma.firm.delete({ where: { id: firmId } });

  await Promise.all(fileKeys.map((key) => deleteStoredFile(key)));

  revalidatePath("/owner", "layout");
  return { error: null };
}
