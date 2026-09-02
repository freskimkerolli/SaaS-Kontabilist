"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export async function markAllNotificationsRead() {
  const admin = await requireAdmin();
  await prisma.notification.updateMany({
    where: { firmId: admin.firmId, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/dashboard");
}
