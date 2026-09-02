import { AppHeader } from "@/components/app-header";
import { requireClient } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireClient();
  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: user.firmId } });

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader title={`Portali · ${firm.name}`} userName={user.name ?? user.email ?? ""} />
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}
