import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verifyTotp } from "@/lib/totp";
import { hashToken } from "@/lib/tokens";
import { isFirmUsable, isTrialExpired } from "@/lib/firm-status";

// Kodet e gabimeve lexohen te login/actions.ts për të shfaqur mesazhin e duhur.
class TwoFactorRequired extends CredentialsSignin {
  code = "2fa_required";
}
class TwoFactorInvalid extends CredentialsSignin {
  code = "2fa_invalid";
}
class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}
class TrialExpired extends CredentialsSignin {
  code = "trial_expired";
}
class AccountInactive extends CredentialsSignin {
  code = "inactive";
}

const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

async function assertNotRateLimited(email: string) {
  const failures = await prisma.loginAttempt.count({
    where: { email, createdAt: { gte: new Date(Date.now() - ATTEMPT_WINDOW_MS) } },
  });
  if (failures >= MAX_FAILED_ATTEMPTS) throw new TooManyAttempts();
}

async function recordFailure(email: string) {
  await prisma.loginAttempt.create({ data: { email } });
}

async function clearFailures(email: string) {
  await prisma.loginAttempt.deleteMany({ where: { email } });
}

/** Kontrollon kodin 2FA pasi fjalëkalimi është verifikuar. */
async function checkSecondFactor(
  account: { totpEnabled: boolean; totpSecret: string | null },
  email: string,
  code: string | undefined
) {
  if (!account.totpEnabled || !account.totpSecret) return;
  if (!code) throw new TwoFactorRequired();
  if (!verifyTotp(account.totpSecret, code)) {
    await recordFailure(email);
    throw new TwoFactorInvalid();
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Fjalëkalimi", type: "password" },
        code: { label: "Kodi 2FA", type: "text" },
      },
      authorize: async (credentials) => {
        const email = (credentials?.email as string | undefined)?.trim().toLowerCase();
        const password = credentials?.password as string | undefined;
        const code = (credentials?.code as string | undefined) || undefined;
        if (!email || !password) return null;

        await assertNotRateLimited(email);

        const owner = await prisma.owner.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
        if (owner) {
          if (!(await bcrypt.compare(password, owner.passwordHash))) {
            await recordFailure(email);
            return null;
          }
          await checkSecondFactor(owner, email, code);
          await clearFailures(email);
          await prisma.owner.update({ where: { id: owner.id }, data: { lastLoginAt: new Date() } });
          return {
            id: owner.id,
            name: owner.name,
            email: owner.email,
            role: "OWNER" as const,
            firmId: null,
            clientId: null,
            staffRole: null,
          };
        }

        const user = await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
          include: { firm: true, client: true },
        });
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
          await recordFailure(email);
          return null;
        }

        // Fjalëkalimi është i saktë — tani mund të tregojmë arsyen konkrete pse s'lejohet hyrja.
        if (isTrialExpired(user.firm)) throw new TrialExpired();
        if (!isFirmUsable(user.firm) || !user.active) throw new AccountInactive();
        if (user.role === "CLIENT" && user.client && !user.client.active) throw new AccountInactive();

        await checkSecondFactor(user, email, code);
        await clearFailures(email);
        await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          firmId: user.firmId,
          clientId: user.clientId,
          staffRole: user.role === "ADMIN" ? user.staffRole : null,
        };
      },
    }),
    // "Hyr si" — pronari i platformës hyn në llogarinë e një kontabilisti me një token njëpërdorimësh
    // 60-sekondësh (krijuar te lib/actions/impersonation.ts), dhe kthehet me të njëjtin mekanizëm.
    Credentials({
      id: "impersonation",
      credentials: { token: { type: "text" } },
      authorize: async (credentials) => {
        const token = credentials?.token as string | undefined;
        if (!token) return null;

        const record = await prisma.impersonationToken.findUnique({ where: { tokenHash: hashToken(token) } });
        if (!record || record.usedAt || record.expiresAt < new Date()) return null;
        await prisma.impersonationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });

        if (record.targetType === "OWNER") {
          const owner = await prisma.owner.findUnique({ where: { id: record.targetId } });
          if (!owner) return null;
          return {
            id: owner.id,
            name: owner.name,
            email: owner.email,
            role: "OWNER" as const,
            firmId: null,
            clientId: null,
            staffRole: null,
          };
        }

        const user = await prisma.user.findUnique({ where: { id: record.targetId } });
        if (!user) return null;
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          firmId: user.firmId,
          clientId: user.clientId,
          staffRole: user.role === "ADMIN" ? user.staffRole : null,
          impersonatorId: record.ownerId,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role as "ADMIN" | "CLIENT" | "OWNER";
        token.firmId = (user as { firmId: string | null }).firmId;
        token.clientId = (user as { clientId?: string | null }).clientId ?? null;
        token.staffRole = (user as { staffRole?: "OWNER" | "MEMBER" | null }).staffRole ?? null;
        token.impersonatorId = (user as { impersonatorId?: string | null }).impersonatorId ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "ADMIN" | "CLIENT" | "OWNER";
        session.user.firmId = token.firmId as string | null;
        session.user.clientId = token.clientId as string | null;
        session.user.staffRole = token.staffRole as "OWNER" | "MEMBER" | null;
        session.user.impersonatorId = (token.impersonatorId as string | null) ?? null;
      }
      return session;
    },
  },
});
