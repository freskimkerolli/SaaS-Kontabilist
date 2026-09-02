"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { assertClientInFirm, assertTaskInFirm } from "@/lib/tenant";
import { logAudit } from "@/lib/audit";

export type ActionState = { error: string | null };

const createTaskSchema = z.object({
  title: z.string().min(2, "Titulli është i detyrueshëm"),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  clientId: z.string().optional(),
});

export async function createTask(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const admin = await requireAdmin();

  const parsed = createTaskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    dueDate: formData.get("dueDate") || undefined,
    clientId: formData.get("clientId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  if (parsed.data.clientId) {
    await assertClientInFirm(parsed.data.clientId, admin.firmId);
  }

  const task = await prisma.task.create({
    data: {
      firmId: admin.firmId,
      clientId: parsed.data.clientId || null,
      title: parsed.data.title,
      description: parsed.data.description || null,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
      createdById: admin.id,
    },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "TASK_CREATED",
    entityType: "Task",
    entityId: task.id,
    summary: `Detyra "${task.title}" u krijua.`,
  });

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { error: null };
}

export async function completeTask(taskId: string) {
  const admin = await requireAdmin();
  const existing = await assertTaskInFirm(taskId, admin.firmId);

  await prisma.task.update({
    where: { id: taskId },
    data: { status: "DONE", completedAt: new Date() },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "TASK_COMPLETED",
    entityType: "Task",
    entityId: taskId,
    summary: `Detyra "${existing.title}" u përfundua.`,
  });

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
}

export async function reopenTask(taskId: string) {
  const admin = await requireAdmin();
  const existing = await assertTaskInFirm(taskId, admin.firmId);

  await prisma.task.update({
    where: { id: taskId },
    data: { status: "PENDING", completedAt: null },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "TASK_REOPENED",
    entityType: "Task",
    entityId: taskId,
    summary: `Detyra "${existing.title}" u rihap.`,
  });

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
}

export async function deleteTask(taskId: string) {
  const admin = await requireAdmin();
  const existing = await assertTaskInFirm(taskId, admin.firmId);

  await prisma.task.delete({ where: { id: taskId } });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "TASK_DELETED",
    entityType: "Task",
    entityId: taskId,
    summary: `Detyra "${existing.title}" u fshi.`,
  });

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
}
