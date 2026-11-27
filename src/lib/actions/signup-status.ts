"use server";

import { prisma } from "@/lib/prisma";

export async function checkSignupStatus(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { firm: { select: { active: true } } },
  });
  return { ready: Boolean(user?.firm.active), email };
}
