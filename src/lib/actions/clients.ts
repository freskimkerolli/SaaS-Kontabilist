"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { assertClientInFirm } from "@/lib/tenant";
import { logAudit } from "@/lib/audit";
import { emailClientWelcome } from "@/lib/notify";

const createClientSchema = z.object({
  name: z.string().min(2, "Emri është i detyrueshëm"),
  companyNumber: z.string().optional(),
  contactPerson: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  notes: z.string().optional(),
  loginEmail: z.string().email("Email i pavlefshëm për kyçje"),
  password: z.string().min(6, "Fjalëkalimi duhet të ketë të paktën 6 shkronja"),
});

export type ActionState = { error: string | null };

export async function createClient(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const admin = await requireAdmin();

  const parsed = createClientSchema.safeParse({
    name: formData.get("name"),
    companyNumber: formData.get("companyNumber") || undefined,
    contactPerson: formData.get("contactPerson") || undefined,
    email: formData.get("email") || "",
    phone: formData.get("phone") || undefined,
    notes: formData.get("notes") || undefined,
    loginEmail: formData.get("loginEmail"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId } });
  const clientCount = await prisma.client.count({ where: { firmId: admin.firmId } });
  if (clientCount >= firm.clientLimit) {
    return {
      error: `Ke arritur limitin e ${firm.clientLimit} klientëve për paketën ${firm.plan}. Përditëso paketën për të shtuar më shumë klientë.`,
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.data.loginEmail },
  });
  if (existingUser) {
    return { error: "Ky email kyçjeje përdoret tashmë." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const client = await prisma.client.create({
    data: {
      firmId: admin.firmId,
      name: parsed.data.name,
      companyNumber: parsed.data.companyNumber || null,
      contactPerson: parsed.data.contactPerson || null,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      notes: parsed.data.notes || null,
      users: {
        create: {
          firmId: admin.firmId,
          name: parsed.data.contactPerson || parsed.data.name,
          email: parsed.data.loginEmail,
          passwordHash,
          role: "CLIENT",
        },
      },
    },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "CLIENT_CREATED",
    entityType: "Client",
    entityId: client.id,
    summary: `Klienti "${client.name}" u krijua.`,
  });

  await emailClientWelcome({
    email: parsed.data.loginEmail,
    clientName: parsed.data.contactPerson || client.name,
    firmName: firm.name,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/clients");
  redirect(`/dashboard/clients/${client.id}`);
}

const updateClientSchema = z.object({
  name: z.string().min(2),
  companyNumber: z.string().optional(),
  contactPerson: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  notes: z.string().optional(),
});

export async function updateClient(
  clientId: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const admin = await requireAdmin();
  await assertClientInFirm(clientId, admin.firmId);

  const parsed = updateClientSchema.safeParse({
    name: formData.get("name"),
    companyNumber: formData.get("companyNumber") || undefined,
    contactPerson: formData.get("contactPerson") || undefined,
    email: formData.get("email") || "",
    phone: formData.get("phone") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  await prisma.client.update({
    where: { id: clientId },
    data: {
      name: parsed.data.name,
      companyNumber: parsed.data.companyNumber || null,
      contactPerson: parsed.data.contactPerson || null,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      notes: parsed.data.notes || null,
    },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "CLIENT_UPDATED",
    entityType: "Client",
    entityId: clientId,
    summary: `Klienti "${parsed.data.name}" u përditësua.`,
  });

  revalidatePath(`/dashboard/clients/${clientId}`);
  return { error: null };
}

export async function toggleClientActive(clientId: string, active: boolean) {
  const admin = await requireAdmin();
  const client = await assertClientInFirm(clientId, admin.firmId);

  await prisma.client.update({ where: { id: clientId }, data: { active } });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "CLIENT_STATUS_CHANGED",
    entityType: "Client",
    entityId: clientId,
    summary: `Klienti "${client.name}" u bë ${active ? "aktiv" : "joaktiv"}.`,
  });

  revalidatePath("/dashboard/clients");
  revalidatePath(`/dashboard/clients/${clientId}`);
}
