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
import { toggleFirmActive } from "@/lib/actions/owner";
import { FirmPlanForm } from "./firm-plan-form";
import { DeleteFirmDialog } from "./delete-firm-dialog";
import { ResetPasswordButton } from "@/components/reset-password-button";
import { resetFirmAdminPassword } from "@/lib/actions/account";
import { PlatformStats } from "./platform-stats";
import {
  NEUTRAL_SUBSCRIPTION_STATUSES,
  PENDING_SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_STATUS_LABELS,
} from "./status-labels";
import { isTrialExpired } from "@/lib/firm-status";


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
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">Paneli i platformës</h1>
        <p className="text-sm text-muted-foreground">Pamje e përgjithshme e të gjitha studiove.</p>
      </div>

      <PlatformStats />

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Studiot kontabël ({firms.length})</h2>
          <p className="text-sm text-muted-foreground">
            Krijo një studio të re kur dikush paguan për një paketë.
          </p>
        </div>
        <Button render={<Link href="/owner/new" />} nativeButton={false}>
          <Plus className="size-4" />
          Studio e re
        </Button>
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Studio / kontabilisti</TableHead>
                <TableHead>Klientë</TableHead>
                <TableHead>Paketa</TableHead>
                <TableHead>Faturimi</TableHead>
                <TableHead>Statusi</TableHead>
                <TableHead />
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {firms.map((firm) => (
                <TableRow key={firm.id}>
                  <TableCell className="max-w-72">
                    <Link
                      href={`/owner/firms/${firm.id}`}
                      className="block truncate font-medium hover:text-primary"
                      title={firm.name}
                    >
                      {firm.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground" title={firm.users[0]?.email}>
                      {firm.users[0]?.email ?? "—"}
                    </p>
                    {firm.trialEndsAt && firm.subscriptionStatus === "trialing" && (
                      <p className="text-xs font-medium text-primary">
                        Prova deri më {firm.trialEndsAt.toLocaleDateString("sq-AL")}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    {firm._count.clients} / {firm.clientLimit}
                  </TableCell>
                  <TableCell>
                    <FirmPlanForm firmId={firm.id} plan={firm.plan} />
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
                    {firm.active && !isTrialExpired(firm) ? (
                      <span className="inline-flex items-center gap-1.5 text-sm">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        Aktive
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-slate-300" />
                        Joaktive
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <form
                      action={async () => {
                        "use server";
                        await toggleFirmActive(firm.id, !firm.active || isTrialExpired(firm));
                      }}
                    >
                      <Button type="submit" size="sm" variant="outline">
                        {firm.active && !isTrialExpired(firm)
                          ? "Çaktivizo"
                          : firm.subscriptionStatus === "pending_bank_transfer"
                            ? "Konfirmo pagesën"
                            : "Aktivizo"}
                      </Button>
                    </form>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                    <ResetPasswordButton
                      iconOnly
                      subject={firm.users[0]?.email ?? firm.name}
                      action={resetFirmAdminPassword.bind(null, firm.id)}
                    />
                    <DeleteFirmDialog
                      firmId={firm.id}
                      firmName={firm.name}
                      clientCount={firm._count.clients}
                      hasStripeSubscription={Boolean(firm.stripeSubscriptionId)}
                    />
                    </div>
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
