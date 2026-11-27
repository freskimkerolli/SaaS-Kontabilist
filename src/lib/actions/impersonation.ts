"use server";

import { signIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOwner, requireUser } from "@/lib/session";
import { generateToken, hashToken } from "@/lib/tokens";
import { logAudit } from "@/lib/audit";

const TOKEN_TTL_MS = 60 * 1000;

async function createToken(targetType: "USER" | "OWNER", targetId: string, ownerId: string) {
  const token = generateToken();
  await prisma.impersonationToken.create({
    data: {
      tokenHash: hashToken(token),
      targetType,
      targetId,
      ownerId,
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
    },
  });
  return token;
}

/** Pronari hyn në panelin e kontabilistit kryesor të një studioje, p.sh. për t'i dhënë ndihmë. */
export async function impersonateFirm(firmId: string) {
  const owner = await requireOwner();

  const admin = await prisma.user.findFirst({
    where: { firmId, role: "ADMIN" },
    orderBy: [{ staffRole: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true },
  });
  if (!admin) throw new Error("Studioja nuk ka kontabilist.");

  // Gjurmë në audit log-un e studios: kontabilisti e sheh që pronari i platformës ka hyrë.
  await logAudit({
    firmId,
    actor: { id: admin.id, name: `Pronari i platformës (${owner.name ?? owner.email})` },
    action: "OWNER_IMPERSONATION",
    entityType: "User",
    entityId: admin.id,
    summary: `Pronari i platformës hyri si ${admin.name} për mbështetje.`,
  });

  const token = await createToken("USER", admin.id, owner.id);
  await signIn("impersonation", { token, redirectTo: "/dashboard" });
}

/** Kthehet nga "Hyr si" te paneli i pronarit pa kërkuar fjalëkalimin përsëri. */
export async function stopImpersonation() {
  const user = await requireUser();
  if (!user.impersonatorId) return;
  const token = await createToken("OWNER", user.impersonatorId, user.impersonatorId);
  await signIn("impersonation", { token, redirectTo: "/owner" });
}
