"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

export type ChangePasswordState = { error: string | null; success?: boolean };

const schema = z
  .object({
    currentPassword: z.string().min(1, "Shkruaj fjalëkalimin aktual"),
    newPassword: z.string().min(8, "Fjalëkalimi i ri duhet të ketë të paktën 8 shkronja"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Fjalëkalimet e reja nuk përputhen",
  });

export async function changePassword(
  _prevState: ChangePasswordState,
  formData: FormData
): Promise<ChangePasswordState> {
  const user = await requireUser();
  if (user.impersonatorId) return { error: "S'mund ta ndryshosh fjalëkalimin gjatë 'Hyr si'." };

  const parsed = schema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  const account =
    user.role === "OWNER"
      ? await prisma.owner.findUnique({ where: { id: user.id }, select: { passwordHash: true } })
      : await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!account) return { error: "Llogaria nuk u gjet." };

  const valid = await bcrypt.compare(parsed.data.currentPassword, account.passwordHash);
  if (!valid) return { error: "Fjalëkalimi aktual është i pasaktë." };

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  if (user.role === "OWNER") {
    await prisma.owner.update({ where: { id: user.id }, data: { passwordHash } });
  } else {
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  }

  return { error: null, success: true };
}

export type ResetPasswordResult = { error: string | null; email?: string; password?: string };

function generatePassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

async function resetUserPassword(userId: string, email: string): Promise<ResetPasswordResult> {
  const password = generatePassword();
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(password, 10) },
  });
  return { error: null, email, password };
}

/** Pronari i platformës rivendos fjalëkalimin e kontabilistit kryesor të një studioje. */
export async function resetFirmAdminPassword(firmId: string): Promise<ResetPasswordResult> {
  const user = await requireUser();
  if (user.role !== "OWNER") return { error: "Nuk ke leje." };

  const admin = await prisma.user.findFirst({
    where: { firmId, role: "ADMIN" },
    orderBy: [{ staffRole: "asc" }, { createdAt: "asc" }],
    select: { id: true, email: true },
  });
  if (!admin) return { error: "Studioja nuk ka kontabilist." };
  return resetUserPassword(admin.id, admin.email);
}

/** Kontabilisti rivendos fjalëkalimin e portalit të një klienti të studios së vet. */
export async function resetClientPassword(clientId: string): Promise<ResetPasswordResult> {
  const user = await requireUser();
  if (user.role !== "ADMIN" || !user.firmId) return { error: "Nuk ke leje." };

  const clientUser = await prisma.user.findFirst({
    where: { clientId, firmId: user.firmId, role: "CLIENT" },
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true },
  });
  if (!clientUser) return { error: "Ky klient nuk ka llogari kyçjeje." };

  const result = await resetUserPassword(clientUser.id, clientUser.email);
  await logAudit({
    firmId: user.firmId,
    actor: user,
    action: "CLIENT_PASSWORD_RESET",
    entityType: "Client",
    entityId: clientId,
    summary: `Fjalëkalimi i portalit për ${clientUser.email} u rivendos.`,
  });
  return result;
}
