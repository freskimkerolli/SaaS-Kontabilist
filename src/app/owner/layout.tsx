import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/sidebar-nav";
import { requireOwner } from "@/lib/session";

const NAV: NavItem[] = [
  { href: "/owner", label: "Paneli i platformës", icon: "dashboard", exact: true },
  { href: "/owner/new", label: "Studio e re", icon: "firms" },
];

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const owner = await requireOwner();

  return (
    <AppShell
      workspace="Kontabilisti"
      workspaceLabel="Pronari i platformës"
      nav={NAV}
      userName={owner.name ?? owner.email ?? ""}
      userEmail={owner.email ?? ""}
      wide
    >
      {children}
    </AppShell>
  );
}
