import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  ExternalLink,
  FileText,
  Inbox,
  Plus,
  Users,
} from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app-shell";
import { EmptyState, StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { reviewDocument } from "@/lib/actions/documents";
import { resolveMissingRequest } from "@/lib/actions/missing-requests";
import { DOCUMENT_TYPE_LABELS } from "@/lib/labels";
import { daysUntil, getTaxDeadlines } from "@/lib/tax-deadlines";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const firmId = admin.firmId;
  const now = new Date();

  const [
    totalClients,
    newDocuments,
    missingRequests,
    lateClientIds,
    clientsWithMissing,
    clientsWithNewDocs,
    recentDocuments,
    missingList,
  ] = await Promise.all([
    prisma.client.count({ where: { firmId } }),
    prisma.document.count({ where: { status: "NEW", client: { firmId } } }),
    prisma.missingDocumentRequest.count({ where: { resolvedAt: null, client: { firmId } } }),
    prisma.payment.findMany({
      where: { paidAt: null, dueDate: { lt: now }, client: { firmId } },
      select: { clientId: true },
      distinct: ["clientId"],
    }),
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
    prisma.document.findMany({
      where: { status: "NEW", client: { firmId } },
      orderBy: { uploadedAt: "desc" },
      take: 10,
      include: { client: true },
    }),
    prisma.missingDocumentRequest.findMany({
      where: { resolvedAt: null, client: { firmId } },
      orderBy: { requestedAt: "desc" },
      take: 10,
      include: { client: true },
    }),
  ]);

  const redClientIds = new Set(clientsWithMissing.map((c) => c.clientId));
  const yellowClientIds = new Set(
    clientsWithNewDocs.map((c) => c.clientId).filter((id) => !redClientIds.has(id))
  );
  const greenCount = Math.max(totalClients - redClientIds.size - yellowClientIds.size, 0);

  const health = [
    { label: "Mungojnë dokumente", value: redClientIds.size, bar: "bg-red-500", dot: "bg-red-500" },
    { label: "Për t'u shqyrtuar", value: yellowClientIds.size, bar: "bg-amber-400", dot: "bg-amber-400" },
    { label: "Në rregull", value: greenCount, bar: "bg-emerald-500", dot: "bg-emerald-500" },
  ];

  const upcomingDeadlines = getTaxDeadlines(now, new Date(now.getTime() + 30 * 86_400_000)).slice(0, 4);
  const firstName = (admin.name ?? "").split(" ")[0];
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/Belgrade" }).format(now)
  );
  const greeting = hour < 11 ? "Mirëmëngjes" : hour < 18 ? "Mirëdita" : "Mirëmbrëma";
  const today = new Intl.DateTimeFormat("sq-AL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Belgrade",
  }).format(now);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={<span className="capitalize">{today}</span>}
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        description="Ja çfarë kërkon vëmendjen tënde sot."
        actions={
          <Button render={<Link href="/dashboard/clients/new" />} nativeButton={false}>
            <Plus className="size-4" />
            Klient i ri
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Klientë gjithsej"
          value={totalClients}
          hint={`${greenCount} në rregull`}
          icon={Users}
          tone="indigo"
          href="/dashboard/clients"
        />
        <StatCard
          label="Dokumente të reja"
          value={newDocuments}
          hint={`nga ${clientsWithNewDocs.length} klientë`}
          icon={FileText}
          tone="sky"
        />
        <StatCard
          label="Dokumente që mungojnë"
          value={missingRequests}
          hint={`te ${redClientIds.size} klientë`}
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Pagesa të vonuara"
          value={lateClientIds.length}
          hint={lateClientIds.length === 1 ? "klient me borxh" : "klientë me borxh"}
          icon={CircleDollarSign}
          tone="red"
          href="/dashboard/reports"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Gjendja e klientëve</CardTitle>
            <CardDescription>Sa klientë kanë punë të hapura me ty.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
              {totalClients > 0 &&
                health.map((h) =>
                  h.value > 0 ? (
                    <div
                      key={h.label}
                      className={h.bar}
                      style={{ width: `${(h.value / totalClients) * 100}%` }}
                      title={`${h.label}: ${h.value}`}
                    />
                  ) : null
                )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {health.map((h) => (
                <div key={h.label} className="rounded-lg bg-muted/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className={`size-2 rounded-full ${h.dot}`} />
                    {h.label}
                  </div>
                  <p className="mt-1 font-heading text-xl font-bold tabular-nums">{h.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Afatet e ardhshme</CardTitle>
            <CardAction>
              <Link
                href="/dashboard/deadlines"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Të gjitha
                <ArrowRight className="size-3.5" />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-1">
            {upcomingDeadlines.length === 0 && (
              <EmptyState icon={CalendarClock} title="Asnjë afat në 30 ditët e ardhshme" className="py-4" />
            )}
            {upcomingDeadlines.map((d) => {
              const days = daysUntil(d.dueDate, now);
              const urgent = days <= 3;
              return (
                <div key={d.key} className="flex items-center gap-3 rounded-lg px-1 py-2">
                  <div
                    className={`flex size-10 shrink-0 flex-col items-center justify-center rounded-lg text-center leading-none ${
                      urgent ? "bg-red-500/10 text-red-600" : "bg-primary/8 text-primary"
                    }`}
                  >
                    <span className="text-sm font-bold">{d.dueDate.getDate()}</span>
                    <span className="text-[10px] uppercase">
                      {d.dueDate.toLocaleDateString("sq-AL", { month: "short" })}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{d.title}</p>
                    <p className={`text-xs ${urgent ? "font-medium text-red-600" : "text-muted-foreground"}`}>
                      {days === 0 ? "Sot" : days === 1 ? "Nesër" : `Pas ${days} ditësh`}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dokumentet e reja</CardTitle>
            <CardDescription>Të ngarkuara nga klientët, ende pa u shqyrtuar.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentDocuments.length === 0 && (
              <EmptyState icon={Inbox} title="Asnjë dokument i ri" description="Kur klientët ngarkojnë dokumente, shfaqen këtu." />
            )}
            {recentDocuments.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 p-3 transition-colors hover:bg-muted/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
                    <FileText className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/clients/${doc.clientId}`}
                      className="block truncate text-sm font-medium hover:text-primary"
                    >
                      {doc.client.name}
                    </Link>
                    <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                      <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                        {DOCUMENT_TYPE_LABELS[doc.type]}
                      </Badge>
                      <span className="truncate">{doc.fileName}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <a
                    href={`/api/documents/${doc.id}/file`}
                    target="_blank"
                    rel="noreferrer"
                    title="Hap dokumentin"
                    className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                  <form
                    action={async () => {
                      "use server";
                      await reviewDocument(doc.id, "REVIEWED");
                    }}
                  >
                    <Button type="submit" size="sm" variant="outline">
                      <CheckCircle2 className="size-3.5" />
                      E shqyrtuar
                    </Button>
                  </form>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dokumente që mungojnë</CardTitle>
            <CardDescription>Kërkesat që ende presin përgjigje nga klienti.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {missingList.length === 0 && (
              <EmptyState icon={CheckCircle2} title="Asgjë nuk mungon" description="Të gjitha kërkesat për dokumente janë zgjidhur." />
            )}
            {missingList.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 p-3 transition-colors hover:bg-muted/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600">
                    <AlertTriangle className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/clients/${req.clientId}`}
                      className="block truncate text-sm font-medium hover:text-primary"
                    >
                      {req.client.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{req.title}</p>
                  </div>
                </div>
                <form
                  action={async () => {
                    "use server";
                    await resolveMissingRequest(req.id);
                  }}
                >
                  <Button type="submit" size="sm" variant="outline">
                    Zgjidhur
                  </Button>
                </form>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
