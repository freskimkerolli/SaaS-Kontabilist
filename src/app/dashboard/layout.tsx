import { AppHeader } from "@/components/app-header";
import { NotificationBell } from "@/components/notification-bell";
import { requireAdmin, isFirmOwner } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: user.firmId } });
  const owner = isFirmOwner(user);

  const links = [
    { href: "/dashboard", label: "Paneli" },
    { href: "/dashboard/clients", label: "Klientët" },
    { href: "/dashboard/tasks", label: "Detyra" },
    { href: "/dashboard/reports", label: "Raporte" },
    ...(owner ? [{ href: "/dashboard/audit-log", label: "Audit log" }] : []),
    ...(owner ? [{ href: "/dashboard/staff", label: "Stafi" }] : []),
  ];

  return (
    <div className="min-h-screen bg-muted/30">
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
