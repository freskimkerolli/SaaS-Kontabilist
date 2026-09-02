import Link from "next/link";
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Klientët ({clients.length})</h1>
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

      <Card>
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
                      className="font-medium hover:underline"
                    >
                      {client.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {client.contactPerson || client.email || "-"}
                  </TableCell>
                  <TableCell>
                    {client._count.documents > 0 ? (
                      <Badge>{client._count.documents}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {client._count.missingRequests > 0 ? (
                      <Badge variant="destructive">{client._count.missingRequests}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {client.payments.length > 0 ? (
                      <Badge variant="destructive">Vonuar</Badge>
                    ) : (
                      <span className="text-muted-foreground">Në rregull</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {client.active ? (
                      <Badge variant="secondary">Aktiv</Badge>
                    ) : (
                      <Badge variant="outline">Joaktiv</Badge>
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
