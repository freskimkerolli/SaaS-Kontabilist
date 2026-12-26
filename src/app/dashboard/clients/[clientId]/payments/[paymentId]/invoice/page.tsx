import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { effectivePaymentStatus } from "@/lib/payment-status";
import { PrintButton } from "./print-button";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ clientId: string; paymentId: string }>;
}) {
  const { clientId, paymentId } = await params;
  const admin = await requireAdmin();

  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, clientId, client: { firmId: admin.firmId } },
    include: { client: { include: { firm: true } } },
  });
  if (!payment) notFound();
  if (payment.client.firm.plan === "STARTER") notFound();

  const status = effectivePaymentStatus(payment);

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-8 print:p-0">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-2xl font-bold sm:text-[28px]">Fatura</h1>
        <PrintButton />
      </div>

      <div className="space-y-8 rounded-lg border p-8 print:border-0">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-lg font-semibold">{payment.client.firm.name}</p>
            {payment.client.firm.contactEmail && (
              <p className="text-sm text-muted-foreground">{payment.client.firm.contactEmail}</p>
            )}
          </div>
          <div className="text-right text-sm text-muted-foreground">
            <p>Fatura #{payment.id.slice(-8).toUpperCase()}</p>
            <p>Data: {payment.createdAt.toLocaleDateString("sq-AL")}</p>
          </div>
        </div>

        <div>
          <p className="text-sm text-muted-foreground">Faturohet:</p>
          <p className="font-medium">{payment.client.name}</p>
          {payment.client.companyNumber && (
            <p className="text-sm text-muted-foreground">NIPT: {payment.client.companyNumber}</p>
          )}
          {payment.client.email && (
            <p className="text-sm text-muted-foreground">{payment.client.email}</p>
          )}
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="pb-2 font-normal">Përshkrimi</th>
              <th className="pb-2 text-right font-normal">Afati</th>
              <th className="pb-2 text-right font-normal">Shuma</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="py-3">{payment.description}</td>
              <td className="py-3 text-right">{payment.dueDate.toLocaleDateString("sq-AL")}</td>
              <td className="py-3 text-right">{Number(payment.amount).toFixed(2)} €</td>
            </tr>
          </tbody>
        </table>

        <div className="flex items-center justify-between border-t pt-4">
          <p className="text-sm text-muted-foreground">
            Statusi: <span className="font-medium text-foreground">{PAYMENT_STATUS_LABELS[status]}</span>
            {payment.paidAt && ` — paguar më ${payment.paidAt.toLocaleDateString("sq-AL")}`}
          </p>
          <p className="text-lg font-semibold">{Number(payment.amount).toFixed(2)} €</p>
        </div>
      </div>
    </div>
  );
}
