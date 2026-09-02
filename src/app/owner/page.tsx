import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { PLAN_LABELS, PLAN_PRICE_EUR } from "@/lib/plans";
import { toggleFirmActive } from "@/lib/actions/owner";
import { FirmPlanForm } from "./firm-plan-form";

const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  active: "Aktiv (Paddle)",
  trialing: "Në provë",
  past_due: "Pagesë e vonuar",
  canceled: "Anuluar",
  unpaid: "Papaguar",
  incomplete: "I papërfunduar",
  incomplete_expired: "Skaduar",
  pending_bank_transfer: "Pritet transfertë bankare",
  bank_transfer: "Transfertë bankare",
};

const NEUTRAL_SUBSCRIPTION_STATUSES = new Set(["active", "trialing", "bank_transfer"]);
const PENDING_SUBSCRIPTION_STATUSES = new Set(["pending_bank_transfer"]);

export default async function OwnerPage() {
  const firms = await prisma.firm.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      users: { where: { role: "ADMIN" }, take: 1 },
      _count: { select: { clients: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Studiot kontabël ({firms.length})</h1>
          <p className="text-sm text-muted-foreground">
            Krijo një studio të re kur dikush paguan për një paketë.
          </p>
        </div>
        <Button render={<Link href="/owner/new" />} nativeButton={false}>
          <Plus className="size-4" />
          Studio e re
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Studio</TableHead>
                <TableHead>Kontabilisti (admin)</TableHead>
                <TableHead>Klientë</TableHead>
                <TableHead>Paketa</TableHead>
                <TableHead>Çmimi</TableHead>
                <TableHead>Faturimi</TableHead>
                <TableHead>Statusi</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {firms.map((firm) => (
                <TableRow key={firm.id}>
                  <TableCell className="font-medium">{firm.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {firm.users[0]?.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    {firm._count.clients} / {firm.clientLimit}
                  </TableCell>
                  <TableCell>
                    <FirmPlanForm firmId={firm.id} plan={firm.plan} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {PLAN_PRICE_EUR[firm.plan]}
                  </TableCell>
                  <TableCell>
                    {firm.subscriptionStatus ? (
                      <Badge
                        variant={
                          NEUTRAL_SUBSCRIPTION_STATUSES.has(firm.subscriptionStatus)
                            ? "secondary"
                            : PENDING_SUBSCRIPTION_STATUSES.has(firm.subscriptionStatus)
                              ? "outline"
                              : "destructive"
                        }
                      >
                        {SUBSCRIPTION_STATUS_LABELS[firm.subscriptionStatus] ??
                          firm.subscriptionStatus}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">Manuale</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {firm.active ? (
                      <Badge variant="secondary">Aktive</Badge>
                    ) : (
                      <Badge variant="outline">Joaktive</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <form
                      action={async () => {
                        "use server";
                        await toggleFirmActive(firm.id, !firm.active);
                      }}
                    >
                      <Button type="submit" size="sm" variant="outline">
                        {firm.active
                          ? "Çaktivizo"
                          : firm.subscriptionStatus === "pending_bank_transfer"
                            ? "Konfirmo pagesën & aktivizo"
                            : "Aktivizo"}
                      </Button>
                    </form>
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
