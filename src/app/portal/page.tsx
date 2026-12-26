import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  FolderOpen,
  Receipt,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/stat-card";
import { formatDate, formatEuro } from "@/lib/format";
import { ChatThread } from "@/components/chat-thread";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/session";
import { DOCUMENT_TYPE_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { effectivePaymentStatus } from "@/lib/payment-status";
import { UploadForm } from "./upload-form";
import { ResolveRequestForm } from "./resolve-request-form";

export default async function PortalPage() {
  const user = await requireClient();

  const client = await prisma.client.findUnique({
    where: { id: user.clientId },
    include: {
      documents: { orderBy: { uploadedAt: "desc" }, take: 20 },
      missingRequests: { where: { resolvedAt: null }, orderBy: { requestedAt: "desc" } },
      payments: { orderBy: { dueDate: "desc" } },
    },
  });

  if (!client) return null;

  const paymentsWithStatus = client.payments.map((p) => ({ ...p, status: effectivePaymentStatus(p) }));
  const unpaid = paymentsWithStatus.filter((p) => p.status !== "PAID");
  const unpaidTotal = unpaid.reduce((sum, p) => sum + Number(p.amount), 0);
  const hasLate = unpaid.some((p) => p.status === "LATE");
  const inReview = client.documents.filter((d) => d.status === "NEW").length;

  const summary = [
    {
      label: "Kërkesa të hapura",
      value: client.missingRequests.length,
      icon: AlertCircle,
    },
    { label: "Dokumente në shqyrtim", value: inReview, icon: Clock },
    { label: "Për të paguar", value: formatEuro(unpaidTotal), icon: Wallet },
  ];

  return (
    <div className="space-y-6">
      <section className="brand-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_12px_32px_-12px_oklch(0.45_0.22_285/0.55)] sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-white/10 blur-2xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-fuchsia-300/20 blur-3xl" aria-hidden />
        <div className="relative">
          <p className="text-sm font-medium text-white/75">Portali i klientit</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            Mirë se erdhe, {client.name}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/80">
            Ngarko faturat dhe dokumentet, ndiq pagesat dhe bisedo me kontabilistin, të gjitha në një vend.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {summary.map((item) => (
              <div key={item.label} className="rounded-xl bg-white/12 px-4 py-3 ring-1 ring-white/20 backdrop-blur-sm">
                <div className="flex items-center gap-1.5 text-xs text-white/75">
                  <item.icon className="size-3.5" />
                  {item.label}
                </div>
                <p className="mt-1 font-heading text-xl font-bold tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {client.missingRequests.length > 0 && (
        <Card className="ring-amber-300/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
                <AlertCircle className="size-4" />
              </span>
              Kontabilisti kërkon dokumente
            </CardTitle>
            <CardDescription>Ngarkoji këtu, kërkesa mbyllet vetë pasi e dërgon skedarin.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 lg:grid-cols-2">
            {client.missingRequests.map((req) => (
              <div key={req.id} className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{req.title}</p>
                    {req.description && (
                      <p className="text-sm text-muted-foreground">{req.description}</p>
                    )}
                  </div>
                  {req.dueDate && (
                    <Badge variant="outline" className="border-amber-300 bg-background text-amber-700">
                      Afati: {formatDate(req.dueDate)}
                    </Badge>
                  )}
                </div>
                <ResolveRequestForm requestId={req.id} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Ngarko dokument</CardTitle>
            <CardDescription>Fotografo faturën me telefon ose zgjidh një skedar.</CardDescription>
          </CardHeader>
          <CardContent>
            <UploadForm />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Dokumentet e mia</CardTitle>
            <CardDescription>20 dokumentet e fundit që ke dërguar.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {client.documents.length === 0 && (
              <EmptyState
                icon={FolderOpen}
                title="Ende nuk ke ngarkuar asnjë dokument"
                description="Dokumentet që dërgon shfaqen këtu bashkë me statusin e tyre."
              />
            )}
            {client.documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 p-3 transition-colors hover:bg-muted/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{doc.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {DOCUMENT_TYPE_LABELS[doc.type]} · {formatDate(doc.uploadedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {doc.status === "NEW" ? (
                    <Badge variant="outline" className="border-sky-200 bg-sky-50 text-sky-700">
                      <Clock />
                      Në shqyrtim
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                      <CheckCircle2 />
                      E shqyrtuar
                    </Badge>
                  )}
                  <a
                    href={`/api/documents/${doc.id}/file`}
                    target="_blank"
                    rel="noreferrer"
                    title="Hap dokumentin"
                    className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Bisedë me kontabilistin</CardTitle>
            <CardDescription>Pyetje për dokumente, pagesa apo afate.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChatThread clientId={client.id} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Pagesat</CardTitle>
            <CardDescription>
              {unpaid.length === 0
                ? "Je në rregull me të gjitha pagesat."
                : hasLate
                  ? "Ke pagesa të vonuara."
                  : `${unpaid.length} pagesa në pritje.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {paymentsWithStatus.length === 0 && (
              <EmptyState icon={Receipt} title="Nuk ka pagesa të regjistruara" />
            )}
            {paymentsWithStatus.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{payment.description}</p>
                  <p className="text-xs text-muted-foreground">Afati: {formatDate(payment.dueDate)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-heading text-sm font-bold tabular-nums">{formatEuro(payment.amount)}</span>
                  <Badge
                    variant="outline"
                    className={
                      payment.status === "PAID"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : payment.status === "LATE"
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-amber-200 bg-amber-50 text-amber-700"
                    }
                  >
                    {PAYMENT_STATUS_LABELS[payment.status]}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
