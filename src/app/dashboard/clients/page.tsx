import Link from "next/link";
import { initials } from "@/components/app-shell";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function ClientsPage() {
  const admin = await requireAdmin();
  const now = new Date();

  const [firm, clients] = await Promise.all([
    prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId } }),
    prisma.client.findMany({
      where: { firmId: admin.firmId },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            documents: { where: { status: "NEW" } },
            missingRequests: { where: { resolvedAt: null } },
          },
        },
        payments: {
          where: { paidAt: null, dueDate: { lt: now } },
          select: { id: true },
        },
      },
    }),
  ]);

  const atLimit = clients.length >= firm.clientLimit;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-[28px]">Klientët ({clients.length})</h1>
          <p className="text-sm text-muted-foreground">
            {clients.length} / {firm.clientLimit} sipas paketës {firm.plan}
          </p>
        </div>
        {atLimit ? (
          <Badge variant="destructive">Limiti i klientëve u arrit</Badge>
        ) : (
          <Button render={<Link href="/dashboard/clients/new" />} nativeButton={false}>
            <Plus className="size-4" />
            Klient i ri
          </Button>
        )}
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Klienti</TableHead>
                <TableHead>Kontakti</TableHead>
                <TableHead>Dokumente të reja</TableHead>
                <TableHead>Mungojnë</TableHead>
                <TableHead>Pagesa</TableHead>
                <TableHead>Statusi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/clients/${client.id}`}
                      className="group flex items-center gap-3 font-medium"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                        {initials(client.name)}
                      </span>
                      <span className="group-hover:text-primary">{client.name}</span>
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {client.contactPerson || client.email || "-"}
                  </TableCell>
                  <TableCell>
                    {client._count.documents > 0 ? (
                      <Badge className="bg-sky-500/10 text-sky-700">{client._count.documents} të reja</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {client._count.missingRequests > 0 ? (
                      <Badge className="bg-amber-500/15 text-amber-700">{client._count.missingRequests}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {client.payments.length > 0 ? (
                      <Badge variant="destructive">Vonuar</Badge>
                    ) : (
                      <Badge className="bg-emerald-500/10 text-emerald-700">Në rregull</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {client.active ? (
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        Aktiv
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-slate-300" />
                        Joaktiv
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
