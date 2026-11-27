import Link from "next/link";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { DOCUMENT_TYPE_LABELS } from "@/lib/labels";

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("sq-AL", {
    month: "long",
    year: "numeric",
  });
}

export default async function ReportsPage() {
  const admin = await requireAdmin();
  const firmId = admin.firmId;
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: firmId }, select: { plan: true } });
  if (firm.plan === "STARTER") {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Raporte të avancuara</h1>
        <Card>
          <CardContent className="space-y-3 pt-6 text-sm text-muted-foreground">
            <p>
              Raportet e avancuara (pagesa 6-mujore, eksport CSV, statistika dokumentesh) kërkojnë
              paketën Professional ose Enterprise.
            </p>
            <Button size="sm" render={<Link href="/pricing" />} nativeButton={false}>
              Shiko paketat
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [totalClients, clientsWithMissing, clientsWithNewDocs, payments, documentsByType] =
    await Promise.all([
      prisma.client.count({ where: { firmId } }),
      prisma.missingDocumentRequest.findMany({
        where: { resolvedAt: null, client: { firmId } },
        select: { clientId: true },
        distinct: ["clientId"],
      }),
      prisma.document.findMany({
        where: { status: "NEW", client: { firmId } },
        select: { clientId: true },
        distinct: ["clientId"],
      }),
      prisma.payment.findMany({
        where: { client: { firmId }, dueDate: { gte: sixMonthsAgo } },
        select: { amount: true, status: true, dueDate: true, paidAt: true },
      }),
      prisma.document.groupBy({
        by: ["type"],
        where: { client: { firmId } },
        _count: { _all: true },
      }),
    ]);

  const redClientIds = new Set(clientsWithMissing.map((c) => c.clientId));
  const yellowClientIds = new Set(
    clientsWithNewDocs.map((c) => c.clientId).filter((id) => !redClientIds.has(id))
  );
  const greenCount = Math.max(totalClients - redClientIds.size - yellowClientIds.size, 0);

  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    months.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
  }

  const monthly = new Map<string, { invoiced: number; paid: number; overdue: number }>();
  for (const key of months) monthly.set(key, { invoiced: 0, paid: 0, overdue: 0 });

  for (const payment of payments) {
    const key = monthKey(payment.dueDate);
    const bucket = monthly.get(key);
    if (!bucket) continue;
    const amount = Number(payment.amount);
    bucket.invoiced += amount;
    if (payment.status === "PAID") bucket.paid += amount;
    else if (payment.dueDate < now) bucket.overdue += amount;
  }

  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonth = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;

  const eur = (n: number) => `€${n.toLocaleString("sq-AL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Raporte të avancuara</h1>
          <p className="text-sm text-muted-foreground">
            Pagesat 6-mujore, gjendja e klientëve, dhe statistikat e dokumenteve.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form
            action="/api/reports/documents.csv"
            method="get"
            className="flex items-center gap-1"
            title="Faturat dhe shpenzimet e muajit, me të dhënat e lexuara nga AI"
          >
            <input
              type="month"
              name="month"
              defaultValue={lastMonth}
              aria-label="Muaji i eksportit"
              className="h-7 rounded-md border bg-background px-2 text-sm"
            />
            <Button type="submit" size="sm">
              <Download className="size-4" />
              Faturat (Excel)
            </Button>
          </form>
          <Button
            variant="outline"
            size="sm"
            render={<a href="/api/reports/payments.csv" />}
            nativeButton={false}
          >
            <Download className="size-4" />
            Pagesat (CSV)
          </Button>
          <Button
            variant="outline"
            size="sm"
            render={<a href="/api/reports/clients.csv" />}
            nativeButton={false}
          >
            <Download className="size-4" />
            Klientët (CSV)
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-semibold text-red-600">{redClientIds.size}</p>
            <p className="text-sm text-muted-foreground">🔴 mungojnë dokumente</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-semibold text-amber-600">{yellowClientIds.size}</p>
            <p className="text-sm text-muted-foreground">🟡 për shqyrtim</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-semibold text-emerald-600">{greenCount}</p>
            <p className="text-sm text-muted-foreground">🟢 në rregull</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pagesat sipas muajit</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Muaji</TableHead>
                <TableHead className="text-right">Faturuar</TableHead>
                <TableHead className="text-right">Paguar</TableHead>
                <TableHead className="text-right">Vonuar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {months.map((key) => {
                const bucket = monthly.get(key)!;
                return (
                  <TableRow key={key}>
                    <TableCell className="capitalize">{monthLabel(key)}</TableCell>
                    <TableCell className="text-right">{eur(bucket.invoiced)}</TableCell>
                    <TableCell className="text-right text-emerald-600">{eur(bucket.paid)}</TableCell>
                    <TableCell className="text-right">
                      {bucket.overdue > 0 ? (
                        <span className="text-red-600">{eur(bucket.overdue)}</span>
                      ) : (
                        eur(0)
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dokumentet sipas llojit</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {documentsByType.length === 0 && (
            <p className="text-sm text-muted-foreground">Ende s&apos;ka dokumente.</p>
          )}
          {documentsByType.map((row) => (
            <Badge key={row.type} variant="secondary" className="text-sm">
              {DOCUMENT_TYPE_LABELS[row.type]}: {row._count._all}
            </Badge>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
