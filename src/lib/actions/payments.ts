"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { assertClientInFirm, assertPaymentInFirm } from "@/lib/tenant";
import { logAudit } from "@/lib/audit";

export type ActionState = { error: string | null };

const createSchema = z.object({
  clientId: z.string().min(1),
  description: z.string().min(2, "Përshkrimi është i detyrueshëm"),
  amount: z.coerce.number().positive("Shuma duhet të jetë pozitive"),
  dueDate: z.string().min(1, "Afati është i detyrueshëm"),
  recurring: z.coerce.boolean().optional(),
});

export async function createPayment(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const admin = await requireAdmin();

  const parsed = createSchema.safeParse({
    clientId: formData.get("clientId"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    dueDate: formData.get("dueDate"),
    recurring: formData.get("recurring") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  await assertClientInFirm(parsed.data.clientId, admin.firmId);

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  const allowRecurring = firm.plan !== "STARTER";

  const payment = await prisma.payment.create({
    data: {
      clientId: parsed.data.clientId,
      description: parsed.data.description,
      amount: parsed.data.amount,
      dueDate: new Date(parsed.data.dueDate),
      recurring: allowRecurring ? (parsed.data.recurring ?? false) : false,
    },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "PAYMENT_CREATED",
    entityType: "Payment",
    entityId: payment.id,
    summary: `Pagesa "${payment.description}" (€${payment.amount}) u krijua.`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${parsed.data.clientId}`);
  revalidatePath("/portal");
  return { error: null };
}

export async function duplicatePaymentNextMonth(paymentId: string) {
  const admin = await requireAdmin();
  const payment = await assertPaymentInFirm(paymentId, admin.firmId);

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  if (firm.plan === "STARTER") return;

  const nextDueDate = new Date(payment.dueDate);
  nextDueDate.setMonth(nextDueDate.getMonth() + 1);

  const created = await prisma.payment.create({
    data: {
      clientId: payment.clientId,
      description: payment.description,
      amount: payment.amount,
      dueDate: nextDueDate,
      recurring: payment.recurring,
    },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "PAYMENT_DUPLICATED",
    entityType: "Payment",
    entityId: created.id,
    summary: `Pagesa "${payment.description}" u përsërit për muajin tjetër.`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${payment.clientId}`);
  revalidatePath("/portal");
}

export async function markPaymentPaid(paymentId: string) {
  const admin = await requireAdmin();
  await assertPaymentInFirm(paymentId, admin.firmId);

  const payment = await prisma.payment.update({
    where: { id: paymentId },
    data: { paidAt: new Date(), status: "PAID" },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "PAYMENT_MARKED_PAID",
    entityType: "Payment",
    entityId: payment.id,
    summary: `Pagesa "${payment.description}" (€${payment.amount}) u shënua e paguar.`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${payment.clientId}`);
  revalidatePath("/portal");
}

export async function deletePayment(paymentId: string) {
  const admin = await requireAdmin();
  await assertPaymentInFirm(paymentId, admin.firmId);

  const payment = await prisma.payment.delete({ where: { id: paymentId } });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "PAYMENT_DELETED",
    entityType: "Payment",
    entityId: paymentId,
    summary: `Pagesa "${payment.description}" (€${payment.amount}) u fshi.`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${payment.clientId}`);
  revalidatePath("/portal");
}
