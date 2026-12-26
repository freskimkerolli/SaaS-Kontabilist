import Link from "next/link";
import { Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { NotificationBell } from "@/components/notification-bell";
import { ImpersonationBanner } from "@/components/impersonation-banner";
import type { NavItem } from "@/components/sidebar-nav";
import { requireAdmin, isFirmOwner } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { trialDaysLeft } from "@/lib/firm-status";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: user.firmId } });
  const owner = isFirmOwner(user);
  const daysLeft = firm.subscriptionStatus === "trialing" ? trialDaysLeft(firm) : null;

  const nav: NavItem[] = [
    { href: "/dashboard", label: "Paneli", icon: "dashboard", exact: true },
    { href: "/dashboard/clients", label: "Klientët", icon: "clients" },
    { href: "/dashboard/tasks", label: "Detyrat", icon: "tasks" },
    { href: "/dashboard/deadlines", label: "Afatet tatimore", icon: "deadlines" },
    { href: "/dashboard/reports", label: "Raportet", icon: "reports" },
    ...(owner
      ? ([
          { href: "/dashboard/staff", label: "Stafi", icon: "staff" },
          { href: "/dashboard/audit-log", label: "Audit log", icon: "audit" },
        ] satisfies NavItem[])
      : []),
  ];

  return (
    <AppShell
      workspace={firm.name}
      workspaceLabel="Studio"
      nav={nav}
      userName={user.name ?? user.email ?? ""}
      userEmail={user.email ?? ""}
      actions={<NotificationBell firmId={user.firmId} />}
      banners={
        <>
          <ImpersonationBanner />
          {daysLeft !== null && (
            <div className="brand-gradient text-white print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-sm sm:px-6 lg:px-8">
                <span className="flex items-center gap-2">
                  <Sparkles className="size-4" />
                  {daysLeft > 0
                    ? `Periudha provuese falas: edhe ${daysLeft} ditë.`
                    : "Periudha provuese përfundon sot."}
                </span>
                <Link
                  href="/pricing"
                  className="rounded-full bg-white/15 px-3 py-0.5 font-medium ring-1 ring-white/30 transition-colors hover:bg-white/25"
                >
                  Zgjidh paketën
                </Link>
              </div>
            </div>
          )}
        </>
      }
    >
      {children}
    </AppShell>
  );
}
