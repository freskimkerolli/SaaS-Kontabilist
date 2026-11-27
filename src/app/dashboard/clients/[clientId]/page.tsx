import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChatThread } from "@/components/chat-thread";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { DOCUMENT_TYPE_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { effectivePaymentStatus } from "@/lib/payment-status";
import { reviewDocument, deleteDocument, rerunDocumentExtraction } from "@/lib/actions/documents";
import { isAiExtractionEnabled, canExtract } from "@/lib/ai-extract";
import { resolveMissingRequest, deleteMissingRequest } from "@/lib/actions/missing-requests";
import { markPaymentPaid, deletePayment, duplicatePaymentNextMonth } from "@/lib/actions/payments";
import { toggleClientActive } from "@/lib/actions/clients";
import { resetClientPassword } from "@/lib/actions/account";
import { ResetPasswordButton } from "@/components/reset-password-button";
import { MissingRequestForm } from "./missing-request-form";
import { PaymentForm } from "./payment-form";
import { EditClientForm } from "./edit-client-form";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const admin = await requireAdmin();
  const { clientId } = await params;

  const [client, firm] = await Promise.all([
    prisma.client.findFirst({
      where: { id: clientId, firmId: admin.firmId },
      include: {
        documents: { orderBy: { uploadedAt: "desc" } },
        missingRequests: { orderBy: { requestedAt: "desc" } },
        payments: { orderBy: { dueDate: "desc" } },
        users: true,
        _count: { select: { messages: { where: { senderRole: "CLIENT", readAt: null } } } },
      },
    }),
    prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } }),
  ]);

  if (!client) notFound();

  const hasAdvancedInvoicing = firm.plan !== "STARTER";
  const aiEnabled = isAiExtractionEnabled() && firm.plan !== "STARTER";
  const formatEur = (value: unknown) => (value == null ? "—" : `${Number(value).toFixed(2)} €`);

  const newDocsCount = client.documents.filter((d) => d.status === "NEW").length;
  const openRequests = client.missingRequests.filter((r) => !r.resolvedAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{client.name}</h1>
          <p className="text-sm text-muted-foreground">
            {client.users[0]?.email ?? "Pa llogari kyçjeje"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {client.active ? (
            <Badge variant="secondary">Aktiv</Badge>
          ) : (
            <Badge variant="outline">Joaktiv</Badge>
          )}
          <ResetPasswordButton subject={client.name} action={resetClientPassword.bind(null, clientId)} />
          <form
            action={async () => {
              "use server";
              await toggleClientActive(clientId, !client.active);
            }}
          >
            <Button type="submit" size="sm" variant="outline">
              {client.active ? "Çaktivizo" : "Aktivizo"}
            </Button>
          </form>
        </div>
      </div>

      <Tabs defaultValue="documents">
        <TabsList>
          <TabsTrigger value="documents">
            Dokumente {newDocsCount > 0 && `(${newDocsCount})`}
          </TabsTrigger>
          <TabsTrigger value="missing">
            Mungojnë {openRequests.length > 0 && `(${openRequests.length})`}
          </TabsTrigger>
          <TabsTrigger value="payments">Pagesat</TabsTrigger>
          <TabsTrigger value="chat">
            Chat {client._count.messages > 0 && `(${client._count.messages})`}
          </TabsTrigger>
          <TabsTrigger value="info">Të dhënat</TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-3">
          {client.documents.length === 0 && (
            <p className="text-sm text-muted-foreground">Ende nuk ka dokumente të ngarkuara.</p>
          )}
          {client.documents.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="space-y-3 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{DOCUMENT_TYPE_LABELS[doc.type]}</Badge>
                  <div>
                    <p className="font-medium">{doc.fileName}</p>
                    <p className="text-sm text-muted-foreground">
                      {doc.uploadedAt.toLocaleDateString("sq-AL")}
                      {doc.note ? ` · ${doc.note}` : ""}
                    </p>
                  </div>
                  {doc.status === "NEW" ? (
                    <Badge>E re</Badge>
                  ) : (
                    <Badge variant="secondary">E shqyrtuar</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/documents/${doc.id}/file`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                  <form
                    action={async () => {
                      "use server";
                      await reviewDocument(doc.id, doc.status === "NEW" ? "REVIEWED" : "NEW");
                    }}
                  >
                    <Button type="submit" size="sm" variant="outline">
                      {doc.status === "NEW" ? "Shëno si e shqyrtuar" : "Shëno si e re"}
                    </Button>
                  </form>
                  <form
                    action={async () => {
                      "use server";
                      await deleteDocument(doc.id);
                    }}
                  >
                    <Button type="submit" size="icon" variant="ghost">
                      <Trash2 className="size-4" />
                    </Button>
                  </form>
                </div>
              </div>
              {doc.aiStatus === "done" && (doc.aiVendor || doc.aiTotalAmount) && (
                <div className="grid gap-x-6 gap-y-1 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-3">
                  <p className="sm:col-span-3 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Sparkles className="size-3.5" /> Lexuar me AI — verifiko para regjistrimit
                  </p>
                  <p><span className="text-muted-foreground">Furnitori:</span> {doc.aiVendor ?? "—"}</p>
                  <p><span className="text-muted-foreground">NUI:</span> {doc.aiVendorNumber ?? "—"}</p>
                  <p><span className="text-muted-foreground">Nr. faturës:</span> {doc.aiInvoiceNumber ?? "—"}</p>
                  <p><span className="text-muted-foreground">Data:</span> {doc.aiDate?.toLocaleDateString("sq-AL") ?? "—"}</p>
                  <p><span className="text-muted-foreground">Pa TVSH:</span> {formatEur(doc.aiNetAmount)}</p>
                  <p><span className="text-muted-foreground">TVSH:</span> {formatEur(doc.aiVatAmount)}</p>
                  <p className="font-medium"><span className="font-normal text-muted-foreground">Totali:</span> {formatEur(doc.aiTotalAmount)}</p>
                  <p className="sm:col-span-2"><span className="text-muted-foreground">Kategoria:</span> {doc.aiCategory ?? "—"}</p>
                </div>
              )}
              {doc.aiStatus === "done" && !doc.aiVendor && !doc.aiTotalAmount && doc.aiSummary && (
                <p className="text-sm text-muted-foreground">AI: {doc.aiSummary}</p>
              )}
              {aiEnabled && canExtract(doc.mimeType) && doc.aiStatus !== "done" && (
                <form
                  action={async () => {
                    "use server";
                    await rerunDocumentExtraction(doc.id);
                  }}
                >
                  <Button type="submit" size="sm" variant="ghost" className="text-muted-foreground">
                    <Sparkles className="size-4" />
                    {doc.aiStatus === "failed" ? "Leximi dështoi — provo përsëri" : "Lexo me AI"}
                  </Button>
                </form>
              )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="missing" className="space-y-4">
          <MissingRequestForm clientId={client.id} />
          {client.missingRequests.length === 0 && (
            <p className="text-sm text-muted-foreground">Nuk ka kërkesa për dokumente.</p>
          )}
          {client.missingRequests.map((req) => (
            <Card key={req.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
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
                  {req.resolvedAt ? (
                    <Badge variant="secondary" className="mt-1">
                      Zgjidhur
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="mt-1">
                      Në pritje
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!req.resolvedAt && (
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
                  )}
                  <form
                    action={async () => {
                      "use server";
                      await deleteMissingRequest(req.id);
                    }}
                  >
                    <Button type="submit" size="icon" variant="ghost">
                      <Trash2 className="size-4" />
                    </Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <PaymentForm clientId={client.id} allowRecurring={hasAdvancedInvoicing} />
          {client.payments.length === 0 && (
            <p className="text-sm text-muted-foreground">Ende nuk ka pagesa të regjistruara.</p>
          )}
          {client.payments.map((payment) => {
            const status = effectivePaymentStatus(payment);
            return (
              <Card key={payment.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
                  <div>
                    <p className="font-medium">{payment.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {Number(payment.amount).toFixed(2)} € · Afati:{" "}
                      {payment.dueDate.toLocaleDateString("sq-AL")}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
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
                      {payment.recurring && <Badge variant="outline">Përsëritëse</Badge>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {hasAdvancedInvoicing && (
                      <Link
                        href={`/dashboard/clients/${client.id}/payments/${payment.id}/invoice`}
                        target="_blank"
                        className="text-sm text-muted-foreground hover:text-foreground hover:underline"
                      >
                        Fatura
                      </Link>
                    )}
                    {hasAdvancedInvoicing && payment.recurring && (
                      <form
                        action={async () => {
                          "use server";
                          await duplicatePaymentNextMonth(payment.id);
                        }}
                      >
                        <Button type="submit" size="sm" variant="outline">
                          Krijo për muajin tjetër
                        </Button>
                      </form>
                    )}
                    {status !== "PAID" && (
                      <form
                        action={async () => {
                          "use server";
                          await markPaymentPaid(payment.id);
                        }}
                      >
                        <Button type="submit" size="sm" variant="outline">
                          Shëno si të paguar
                        </Button>
                      </form>
                    )}
                    <form
                      action={async () => {
                        "use server";
                        await deletePayment(payment.id);
                      }}
                    >
                      <Button type="submit" size="icon" variant="ghost">
                        <Trash2 className="size-4" />
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="chat">
          <ChatThread clientId={client.id} />
        </TabsContent>

        <TabsContent value="info">
          <Card>
            <CardHeader>
              <CardTitle>Të dhënat e klientit</CardTitle>
            </CardHeader>
            <CardContent>
              <EditClientForm
                client={{
                  id: client.id,
                  name: client.name,
                  companyNumber: client.companyNumber,
                  contactPerson: client.contactPerson,
                  email: client.email,
                  phone: client.phone,
                  notes: client.notes,
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
