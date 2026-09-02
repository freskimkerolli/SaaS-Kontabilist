import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

function homePathFor(role: "ADMIN" | "CLIENT" | "OWNER") {
  if (role === "OWNER") return "/owner";
  if (role === "ADMIN") return "/dashboard";
  return "/portal";
}

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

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
