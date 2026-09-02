"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { PLAN_LIMITS, PLAN_OPTIONS, PLAN_STAFF_LIMIT } from "@/lib/plans";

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

  revalidatePath("/owner");
  redirect(`/owner?created=${firm.id}`);
}

export async function toggleFirmActive(firmId: string, active: boolean) {
  await requireOwner();

  const firm = await prisma.firm.findUnique({ where: { id: firmId }, select: { subscriptionStatus: true } });
  const clearsPendingBankTransfer = active && firm?.subscriptionStatus === "pending_bank_transfer";

  await prisma.firm.update({
    where: { id: firmId },
    data: {
      active,
      ...(clearsPendingBankTransfer ? { subscriptionStatus: "bank_transfer" } : {}),
    },
  });
  revalidatePath("/owner");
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
  revalidatePath("/owner");
}
