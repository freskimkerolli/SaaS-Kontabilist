"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isFirmOwner } from "@/lib/session";
import { logAudit } from "@/lib/audit";

export type ActionState = { error: string | null };

const inviteStaffSchema = z.object({
  name: z.string().min(2, "Emri është i detyrueshëm"),
  email: z.string().email("Email i pavlefshëm"),
  password: z.string().min(6, "Fjalëkalimi duhet të ketë të paktën 6 shkronja"),
  staffRole: z.enum(["OWNER", "MEMBER"]),
});

export async function inviteStaffMember(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!isFirmOwner(admin)) {
    return { error: "Vetëm kontabilisti pronar mund të shtojë anëtarë të rinj stafi." };
  }

  const parsed = inviteStaffSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    staffRole: formData.get("staffRole"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId } });
  const staffCount = await prisma.user.count({
    where: { firmId: admin.firmId, role: "ADMIN", active: true },
  });
  if (staffCount >= firm.staffLimit) {
    return {
      error: `Ke arritur limitin e ${firm.staffLimit} anëtarëve stafi për paketën ${firm.plan}. Përditëso paketën për të shtuar më shumë.`,
    };
  }

  const existingUser = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existingUser) {
    return { error: "Ky email përdoret tashmë." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const allowRestrictedRole = firm.plan !== "STARTER";
  const staffRole = allowRestrictedRole ? parsed.data.staffRole : "OWNER";

  const member = await prisma.user.create({
    data: {
      firmId: admin.firmId,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: "ADMIN",
      staffRole,
    },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "STAFF_INVITED",
    entityType: "User",
    entityId: member.id,
    summary: `Anëtari i stafit "${member.name}" (${member.email}) u shtua.`,
  });

  revalidatePath("/dashboard/staff");
  redirect("/dashboard/staff");
}

export async function toggleStaffActive(userId: string, active: boolean) {
  const admin = await requireAdmin();
  if (!isFirmOwner(admin)) return;

  const member = await prisma.user.findFirst({
    where: { id: userId, firmId: admin.firmId, role: "ADMIN" },
  });
  if (!member) return;

  if (!active) {
    const activeCount = await prisma.user.count({
      where: { firmId: admin.firmId, role: "ADMIN", active: true },
    });
    if (activeCount <= 1) {
      return; // s'lejohet të mbetet studio pa asnjë kontabilist aktiv
    }
  }

  await prisma.user.update({ where: { id: userId }, data: { active } });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "STAFF_STATUS_CHANGED",
    entityType: "User",
    entityId: userId,
    summary: `Anëtari i stafit "${member.name}" u bë ${active ? "aktiv" : "joaktiv"}.`,
  });

  revalidatePath("/dashboard/staff");
}
