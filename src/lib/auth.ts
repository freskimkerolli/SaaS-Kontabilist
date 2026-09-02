import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Fjalëkalimi", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        const owner = await prisma.owner.findUnique({ where: { email } });
        if (owner) {
          const valid = await bcrypt.compare(password, owner.passwordHash);
          if (!valid) return null;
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

        const user = await prisma.user.findUnique({
          where: { email },
          include: { firm: true },
        });
        if (!user) return null;
        if (!user.firm.active) return null;
        if (!user.active) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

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
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role as "ADMIN" | "CLIENT" | "OWNER";
        token.firmId = (user as { firmId: string | null }).firmId;
        token.clientId = (user as { clientId?: string | null }).clientId ?? null;
        token.staffRole = (user as { staffRole?: "OWNER" | "MEMBER" | null }).staffRole ?? null;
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
      }
      return session;
    },
  },
});
