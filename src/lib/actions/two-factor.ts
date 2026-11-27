"use server";

import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { generateTotpSecret, totpUri, verifyTotp } from "@/lib/totp";

async function loadAccount(user: { id: string; role: string }) {
  return user.role === "OWNER"
    ? prisma.owner.findUnique({
        where: { id: user.id },
        select: { email: true, passwordHash: true, totpSecret: true, totpEnabled: true },
      })
    : prisma.user.findUnique({
        where: { id: user.id },
        select: { email: true, passwordHash: true, totpSecret: true, totpEnabled: true },
      });
}

async function saveAccount(
  user: { id: string; role: string },
  data: { totpSecret?: string | null; totpEnabled?: boolean }
) {
  if (user.role === "OWNER") await prisma.owner.update({ where: { id: user.id }, data });
  else await prisma.user.update({ where: { id: user.id }, data });
}

export type StartTwoFactorResult = { error: string | null; qrDataUrl?: string; secret?: string };

/** Hapi 1: krijon sekretin (ende joaktiv) dhe kthen kodin QR për ta skanuar. */
export async function startTwoFactorSetup(): Promise<StartTwoFactorResult> {
  const user = await requireUser();
  if (user.impersonatorId) return { error: "S'mund ta ndryshosh 2FA gjatë 'Hyr si'." };
  const account = await loadAccount(user);
  if (!account) return { error: "Llogaria nuk u gjet." };
  if (account.totpEnabled) return { error: "Verifikimi me dy hapa është tashmë aktiv." };

  const secret = generateTotpSecret();
  await saveAccount(user, { totpSecret: secret, totpEnabled: false });
  const qrDataUrl = await QRCode.toDataURL(totpUri(secret, account.email), { margin: 1, width: 220 });
  return { error: null, qrDataUrl, secret };
}

export type TwoFactorState = { error: string | null; done?: boolean };

/** Hapi 2: përdoruesi shkruan kodin nga aplikacioni — vetëm atëherë aktivizohet 2FA. */
export async function confirmTwoFactorSetup(_prev: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const user = await requireUser();
  const account = await loadAccount(user);
  if (!account?.totpSecret) return { error: "Fillo konfigurimin përsëri." };

  if (!verifyTotp(account.totpSecret, String(formData.get("code") ?? ""))) {
    return { error: "Kodi është i pasaktë. Kontrollo që ora e telefonit të jetë e saktë dhe provo përsëri." };
  }
  await saveAccount(user, { totpEnabled: true });
  revalidatePath("/account");
  return { error: null, done: true };
}

export async function disableTwoFactor(_prev: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const user = await requireUser();
  if (user.impersonatorId) return { error: "S'mund ta ndryshosh 2FA gjatë 'Hyr si'." };
  const account = await loadAccount(user);
  if (!account) return { error: "Llogaria nuk u gjet." };

  if (!(await bcrypt.compare(String(formData.get("password") ?? ""), account.passwordHash))) {
    return { error: "Fjalëkalimi është i pasaktë." };
  }
  await saveAccount(user, { totpSecret: null, totpEnabled: false });
  revalidatePath("/account");
  return { error: null, done: true };
}
