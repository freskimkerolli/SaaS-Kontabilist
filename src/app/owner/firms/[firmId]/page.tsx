import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, ShieldCheck } from "lucide-react";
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
import { requireOwner } from "@/lib/session";
import { PLAN_LABELS, PLAN_PRICE_EUR } from "@/lib/plans";
import { extendTrial, toggleFirmActive } from "@/lib/actions/owner";
import { impersonateFirm } from "@/lib/actions/impersonation";
import { resetFirmAdminPassword } from "@/lib/actions/account";
import { ResetPasswordButton } from "@/components/reset-password-button";
import { isTrialExpired, trialDaysLeft } from "@/lib/firm-status";
import { SUBSCRIPTION_STATUS_LABELS } from "../../status-labels";
import { DeleteFirmDialog } from "../../delete-firm-dialog";
import { FirmPlanForm } from "../../firm-plan-form";

const DAY_MS = 86_400_000;

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function formatDateTime(date: Date | null) {
  if (!date) return "Asnjëherë";
  return date.toLocaleString("sq-AL", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

async function loadFirm(firmId: string) {
  const since30 = new Date(Date.now() - 30 * DAY_MS);
  const [firm, documentStats, documents30, messages30, openRequests, auditLogs] = await Promise.all([
    prisma.firm.findUnique({
      where: { id: firmId },
      include: {
        users: {
          orderBy: [{ role: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            staffRole: true,
            active: true,
            totpEnabled: true,
            lastLoginAt: true,
            client: { select: { name: true } },
          },
        },
        _count: { select: { clients: true, tasks: true } },
      },
    }),
    prisma.document.aggregate({
      where: { client: { firmId } },
      _count: { _all: true },
      _sum: { fileSize: true },
    }),
    prisma.document.count({ where: { client: { firmId }, uploadedAt: { gte: since30 } } }),
    prisma.message.count({ where: { firmId, createdAt: { gte: since30 } } }),
    prisma.missingDocumentRequest.count({ where: { client: { firmId }, resolvedAt: null } }),
    prisma.auditLog.findMany({ where: { firmId }, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  return { firm, documentStats, documents30, messages30, openRequests, auditLogs };
}

export default async function OwnerFirmDetailPage({
  params,
}: {
  params: Promise<{ firmId: string }>;
}) {
  await requireOwner();
  const { firmId } = await params;
  const { firm, documentStats, documents30, messages30, openRequests, auditLogs } = await loadFirm(firmId);
  if (!firm) notFound();

  const staff = firm.users.filter((u) => u.role === "ADMIN");
  const clientUsers = firm.users.filter((u) => u.role === "CLIENT");
  const lastActivity = firm.users.reduce<Date | null>(
    (latest, u) => (u.lastLoginAt && (!latest || u.lastLoginAt > latest) ? u.lastLoginAt : latest),
    null
  );
  const inTrial = firm.subscriptionStatus === "trialing" || firm.subscriptionStatus === "trial_expired";
  const daysLeft = firm.subscriptionStatus === "trialing" ? trialDaysLeft(firm) : null;
  const primaryAdmin = staff[0];

  const stats = [
    { label: "Klientë", value: `${firm._count.clients} / ${firm.clientLimit}` },
    { label: "Stafi", value: `${staff.filter((u) => u.active).length} / ${firm.staffLimit}` },
    { label: "Dokumente", value: documentStats._count._all, hint: `${documents30} në 30 ditë` },
    { label: "Hapësira", value: formatBytes(documentStats._sum.fileSize ?? 0) },
    { label: "Mesazhe (30 ditë)", value: messages30 },
    { label: "Kërkesa të hapura", value: openRequests },
  ];

  return (
    <div className="space-y-6">
      <Link href="/owner" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" />
        Të gjitha studiot
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold sm:text-[28px]">{firm.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant={firm.active && !isTrialExpired(firm) ? "secondary" : "outline"}>
              {firm.active && !isTrialExpired(firm) ? "Aktive" : "Joaktive"}
            </Badge>
            {firm.subscriptionStatus && (
              <Badge variant="outline">
                {SUBSCRIPTION_STATUS_LABELS[firm.subscriptionStatus] ?? firm.subscriptionStatus}
              </Badge>
            )}
            <span>
              {PLAN_LABELS[firm.plan]} · {PLAN_PRICE_EUR[firm.plan]}
            </span>
            <span>· Krijuar {firm.createdAt.toLocaleDateString("sq-AL")}</span>
            <span>· Aktiviteti i fundit: {formatDateTime(lastActivity)}</span>
          </div>
          {inTrial && firm.trialEndsAt && (
            <p className="text-sm">
              Prova falas {daysLeft !== null ? `përfundon pas ${daysLeft} ditësh` : "ka përfunduar"} (
              {firm.trialEndsAt.toLocaleDateString("sq-AL")}).
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {primaryAdmin && (
            <form
              action={async () => {
                "use server";
                await impersonateFirm(firm.id);
              }}
            >
              <Button type="submit" size="sm">
                <Eye className="size-4" />
                Hyr si kontabilist
              </Button>
            </form>
          )}
          {inTrial && (
            <form
              action={async () => {
                "use server";
                await extendTrial(firm.id, 14);
              }}
            >
              <Button type="submit" size="sm" variant="outline">
                Zgjat provën +14 ditë
              </Button>
            </form>
          )}
          <form
            action={async () => {
              "use server";
              await toggleFirmActive(firm.id, !firm.active || isTrialExpired(firm));
            }}
          >
            <Button type="submit" size="sm" variant="outline">
              {firm.active && !isTrialExpired(firm) ? "Çaktivizo" : "Aktivizo (pagesa u konfirmua)"}
            </Button>
          </form>
          {primaryAdmin && (
            <ResetPasswordButton subject={primaryAdmin.email} action={resetFirmAdminPassword.bind(null, firm.id)} />
          )}
          <DeleteFirmDialog
            firmId={firm.id}
            firmName={firm.name}
            clientCount={firm._count.clients}
            hasStripeSubscription={Boolean(firm.stripeSubscriptionId)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        {stats.map((s) => (
          <Card key={s.label} size="sm">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-lg font-semibold tabular-nums">{s.value}</p>
              {s.hint && <p className="text-xs text-muted-foreground">{s.hint}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Paketa</CardTitle>
          <FirmPlanForm firmId={firm.id} plan={firm.plan} />
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Përdoruesit ({firm.users.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Emri</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roli</TableHead>
                <TableHead>Kyçja e fundit</TableHead>
                <TableHead>Statusi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...staff, ...clientUsers].map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      {u.name}
                      {u.totpEnabled && (
                        <ShieldCheck className="size-4 text-emerald-600" aria-label="2FA aktive" />
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    {u.role === "ADMIN"
                      ? u.staffRole === "OWNER"
                        ? "Kontabilist (pronar)"
                        : "Kontabilist"
                      : `Klient${u.client ? ` · ${u.client.name}` : ""}`}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(u.lastLoginAt)}</TableCell>
                  <TableCell>
                    <Badge variant={u.active ? "secondary" : "outline"}>{u.active ? "Aktiv" : "Joaktiv"}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Aktiviteti i fundit</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {auditLogs.length === 0 && <p className="text-muted-foreground">Ende pa aktivitet.</p>}
          {auditLogs.map((log) => (
            <div key={log.id} className="flex flex-wrap justify-between gap-2 border-b pb-2 last:border-0">
              <span>
                <span className="font-medium">{log.actorName}</span> — {log.summary}
              </span>
              <span className="text-muted-foreground">{formatDateTime(log.createdAt)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
