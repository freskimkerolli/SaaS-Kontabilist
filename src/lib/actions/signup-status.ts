"use server";

import { prisma } from "@/lib/prisma";

export async function checkSignupStatus(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  return { ready: !!user, email };
}
