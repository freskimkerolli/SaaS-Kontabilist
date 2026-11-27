import Link from "next/link";
import { FileText, AlertTriangle, CircleDollarSign, ExternalLink, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  const greenCount = totalClients - redClientIds.size - yellowClientIds.size;

  const health = [
    { label: "klientë gjithsej", value: totalClients, icon: Users, color: "text-foreground" },
    {
      label: "kanë dokumente që mungojnë",
      value: redClientIds.size,
      icon: AlertTriangle,
      color: "text-red-600",
    },
    {
      label: "kanë dokumente për t'u shqyrtuar",
      value: yellowClientIds.size,
      icon: FileText,
      color: "text-amber-600",
    },
    {
      label: "janë në rregull",
      value: Math.max(greenCount, 0),
      icon: CircleDollarSign,
      color: "text-emerald-600",
    },
  ];

  const stats = [
    { label: "Dokumente të reja", value: newDocuments, icon: FileText, color: "text-blue-600" },
    {
      label: "Dokumente që mungojnë",
      value: missingRequests,
      icon: AlertTriangle,
      color: "text-amber-600",
    },
    {
      label: "Klientë me pagesa të vonuara",
      value: lateClientIds.length,
      icon: CircleDollarSign,
      color: "text-red-600",
    },
  ];

  const upcomingDeadlines = getTaxDeadlines(now, new Date(now.getTime() + 30 * 86_400_000)).slice(0, 3);

  return (
    <div className="space-y-8">
      {upcomingDeadlines.length > 0 && (
        <Card size="sm">
          <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="font-medium">Afatet e ardhshme:</span>
            {upcomingDeadlines.map((d) => {
              const days = daysUntil(d.dueDate, now);
              return (
                <span key={d.key} className={days <= 3 ? "text-red-600" : "text-muted-foreground"}>
                  {d.title} — {days === 0 ? "sot" : days === 1 ? "nesër" : `pas ${days} ditësh`}
                </span>
              );
            })}
            <Link href="/dashboard/deadlines" className="ml-auto text-primary hover:underline">
              Të gjitha afatet
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        {health.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className={`rounded-full bg-muted p-3 ${stat.color}`}>
                <stat.icon className="size-6" />
              </div>
              <div>
                <p className="text-2xl font-semibold">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className={`rounded-full bg-muted p-3 ${stat.color}`}>
                <stat.icon className="size-6" />
              </div>
              <div>
                <p className="text-2xl font-semibold">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dokumentet e reja</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentDocuments.length === 0 && (
            <p className="text-sm text-muted-foreground">Nuk ka dokumente të reja.</p>
          )}
          {recentDocuments.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
            >
              <div className="flex items-center gap-3">
                <Badge variant="secondary">{DOCUMENT_TYPE_LABELS[doc.type]}</Badge>
                <div>
                  <Link
                    href={`/dashboard/clients/${doc.clientId}`}
                    className="font-medium hover:underline"
                  >
                    {doc.client.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">{doc.fileName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/documents/${doc.id}/file`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-muted-foreground hover:text-foreground"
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
                    Shëno si e shqyrtuar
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
        </CardHeader>
        <CardContent className="space-y-3">
          {missingList.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nuk ka kërkesa për dokumente të pazgjidhura.
            </p>
          )}
          {missingList.map((req) => (
            <div
              key={req.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
            >
              <div>
                <Link
                  href={`/dashboard/clients/${req.clientId}`}
                  className="font-medium hover:underline"
                >
                  {req.client.name}
                </Link>
                <p className="text-sm text-muted-foreground">{req.title}</p>
              </div>
              <form
                action={async () => {
                  "use server";
                  await resolveMissingRequest(req.id);
                }}
              >
                <Button type="submit" size="sm" variant="outline">
                  Shëno si zgjidhur
                </Button>
              </form>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
