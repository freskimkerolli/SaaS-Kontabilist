import { AppHeader } from "@/components/app-header";
import { requireOwner } from "@/lib/session";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const owner = await requireOwner();

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader title="TechTalent SaaS · Pronari" userName={owner.name ?? owner.email ?? ""} />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
