"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/app-url";
import { generateToken, hashToken } from "@/lib/tokens";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 orë

export type ForgotPasswordState = { error: string | null; sent?: boolean };

export async function requestPasswordReset(
  _prev: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const parsed = z.string().email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: "Shkruaj një email të vlefshëm." };
  const email = parsed.data;

  const [owner, user] = await Promise.all([
    prisma.owner.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { name: true } }),
    prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" }, active: true },
      select: { name: true },
    }),
  ]);
  const account = owner ?? user;

  // Përgjigjja është e njëjtë edhe kur email-i s'ekziston — që të mos zbulohet kush ka llogari.
  if (account) {
    const recent = await prisma.passwordResetToken.count({
      where: { email, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
    });
    if (recent < 3) {
      const token = generateToken();
      await prisma.passwordResetToken.create({
        data: { email, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
      });
      await sendEmail({
        to: email,
        subject: "Rivendos fjalëkalimin",
        paragraphs: [
          `Përshëndetje ${account.name},`,
          "Kemi marrë një kërkesë për të rivendosur fjalëkalimin e llogarisë tënde. Linku vlen për 1 orë dhe mund të përdoret vetëm një herë.",
          "Nëse s'e ke kërkuar ti, injoroje këtë email — fjalëkalimi yt mbetet i pandryshuar.",
        ],
        action: { label: "Vendos fjalëkalim të ri", url: `${getAppUrl()}/reset-password?token=${token}` },
      });
    }
  }

  return { error: null, sent: true };
}

export type ResetPasswordState = { error: string | null; done?: boolean };

const resetSchema = z
  .object({
    token: z.string().min(10),
    password: z.string().min(8, "Fjalëkalimi duhet të ketë të paktën 8 shkronja"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Fjalëkalimet nuk përputhen" });

export async function resetPasswordWithToken(
  _prev: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { error: "Linku ka skaduar ose është përdorur. Kërko një link të ri." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const where = { email: { equals: record.email, mode: "insensitive" as const } };

  await prisma.$transaction([
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.owner.updateMany({ where, data: { passwordHash } }),
    prisma.user.updateMany({ where, data: { passwordHash } }),
    // Fjalëkalim i ri = fillim i pastër: hiq bllokimin nga provat e dështuara.
    prisma.loginAttempt.deleteMany({ where: { email: record.email } }),
  ]);

  return { error: null, done: true };
}
