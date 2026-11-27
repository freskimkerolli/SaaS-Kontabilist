import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isFirmUsable } from "@/lib/firm-status";

function homePathFor(role: "ADMIN" | "CLIENT" | "OWNER") {
  if (role === "OWNER") return "/owner";
  if (role === "ADMIN") return "/dashboard";
  return "/portal";
}

// Sesioni JWT zgjat deri në 30 ditë, kështu që çaktivizimi i një studioje, përdoruesi ose klienti
// duhet kontrolluar në databazë në çdo kërkesë — përndryshe një studio e çaktivizuar për mospagesë
// vazhdon të punojë deri sa t'i skadojë sesioni. `cache` e bën një query të vetme për kërkesë.
export const getCurrentUser = cache(async () => {
  const session = await auth();
  const sessionUser = session?.user;
  if (!sessionUser) return null;

  if (sessionUser.role === "OWNER") {
    const owner = await prisma.owner.findUnique({ where: { id: sessionUser.id }, select: { id: true } });
    return owner ? sessionUser : null;
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      active: true,
      role: true,
      staffRole: true,
      firmId: true,
      clientId: true,
      firm: { select: { active: true, subscriptionStatus: true, trialEndsAt: true } },
      client: { select: { active: true } },
    },
  });
  if (!user) return null;

  if (sessionUser.impersonatorId) {
    // Pronari që ka hyrë "si" ky përdorues mund ta shohë studion edhe kur është e çaktivizuar.
    const owner = await prisma.owner.findUnique({
      where: { id: sessionUser.impersonatorId },
      select: { id: true },
    });
    if (!owner) return null;
  } else {
    if (!user.active || !isFirmUsable(user.firm)) return null;
    if (user.role === "CLIENT" && user.client && !user.client.active) return null;
  }

  // Roli i stafit mund të ketë ndryshuar pas kyçjes — përdor vlerën aktuale nga databaza.
  return {
    ...sessionUser,
    role: user.role,
    firmId: user.firmId,
    clientId: user.clientId,
    staffRole: user.role === "ADMIN" ? user.staffRole : null,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect(homePathFor(user.role));
  return user as typeof user & { firmId: string; staffRole: "OWNER" | "MEMBER" };
}

export function isFirmOwner(user: { staffRole: "OWNER" | "MEMBER" | null }) {
  return user.staffRole === "OWNER";
}

export async function requireClient() {
  const user = await requireUser();
  if (user.role !== "CLIENT" || !user.clientId) redirect(homePathFor(user.role));
  return user as typeof user & { firmId: string; clientId: string };
}

export async function requireOwner() {
  const user = await requireUser();
  if (user.role !== "OWNER") redirect(homePathFor(user.role));
  return user;
}
