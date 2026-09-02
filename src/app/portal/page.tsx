import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Mirë se erdhe, {client.name}</h1>
        <p className="text-sm text-muted-foreground">
          Ngarko faturat, shpenzimet dhe dokumentet e tua për kontabilistin.
        </p>
      </div>

      {client.missingRequests.length > 0 && (
        <Card className="border-amber-300">
          <CardHeader>
            <CardTitle className="text-base">Kontabilisti kërkon dokumente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {client.missingRequests.map((req) => (
              <div key={req.id} className="space-y-2 rounded-lg border p-3">
                <div>
                  <p className="font-medium">{req.title}</p>
                  {req.description && (
                    <p className="text-sm text-muted-foreground">{req.description}</p>
                  )}
                  {req.dueDate && (
                    <p className="text-sm text-muted-foreground">
                      Afati: {req.dueDate.toLocaleDateString("sq-AL")}
                    </p>
                  )}
                </div>
                <ResolveRequestForm requestId={req.id} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Ngarko dokument</CardTitle>
        </CardHeader>
        <CardContent>
          <UploadForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dokumentet e mia</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {client.documents.length === 0 && (
            <p className="text-sm text-muted-foreground">Ende nuk ke ngarkuar asnjë dokument.</p>
          )}
          {client.documents.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
            >
              <div className="flex items-center gap-3">
                <Badge variant="secondary">{DOCUMENT_TYPE_LABELS[doc.type]}</Badge>
                <div>
                  <p className="font-medium">{doc.fileName}</p>
                  <p className="text-sm text-muted-foreground">
                    {doc.uploadedAt.toLocaleDateString("sq-AL")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {doc.status === "NEW" ? (
                  <Badge>Në shqyrtim</Badge>
                ) : (
                  <Badge variant="secondary">E shqyrtuar</Badge>
                )}
                <a
                  href={`/api/documents/${doc.id}/file`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink className="size-4" />
                </a>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bisedë me kontabilistin</CardTitle>
        </CardHeader>
        <CardContent>
          <ChatThread clientId={client.id} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pagesat</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {client.payments.length === 0 && (
            <p className="text-sm text-muted-foreground">Nuk ka pagesa të regjistruara.</p>
          )}
          {client.payments.map((payment) => {
            const status = effectivePaymentStatus(payment);
            return (
              <div
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium">{payment.description}</p>
                  <p className="text-sm text-muted-foreground">
                    {Number(payment.amount).toFixed(2)} € · Afati:{" "}
                    {payment.dueDate.toLocaleDateString("sq-AL")}
                  </p>
                </div>
                <Badge
                  variant={
                    status === "PAID"
                      ? "secondary"
                      : status === "LATE"
                        ? "destructive"
                        : "outline"
                  }
                >
                  {PAYMENT_STATUS_LABELS[status]}
                </Badge>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
