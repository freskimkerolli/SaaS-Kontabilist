import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { NotificationBell } from "@/components/notification-bell";
import { ImpersonationBanner } from "@/components/impersonation-banner";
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

  const links = [
    { href: "/dashboard", label: "Paneli" },
    { href: "/dashboard/clients", label: "Klientët" },
    { href: "/dashboard/tasks", label: "Detyra" },
    { href: "/dashboard/deadlines", label: "Afatet" },
    { href: "/dashboard/reports", label: "Raporte" },
    ...(owner ? [{ href: "/dashboard/audit-log", label: "Audit log" }] : []),
    ...(owner ? [{ href: "/dashboard/staff", label: "Stafi" }] : []),
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      <ImpersonationBanner />
      {daysLeft !== null && (
        <div className="bg-indigo-600 text-white print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 text-sm">
            <span>
              {daysLeft > 0
                ? `Je në periudhën provuese falas — ${daysLeft} ditë të mbetura.`
                : "Periudha provuese përfundon sot."}
            </span>
            <Link href="/pricing" className="font-medium underline underline-offset-2">
              Zgjidh paketën
            </Link>
          </div>
        </div>
      )}
      <div className="print:hidden">
        <AppHeader
          title={firm.name}
          userName={user.name ?? user.email ?? ""}
          links={links}
          actions={<NotificationBell firmId={user.firmId} />}
        />
      </div>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
