import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getBankTransferDetails } from "@/lib/bank-transfer";
import { PLAN_LABELS, PLAN_PRICE_EUR } from "@/lib/plans";

export default async function BankTransferSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ firm?: string }>;
}) {
  const { firm: firmId } = await searchParams;
  const firm = firmId
    ? await prisma.firm.findUnique({ where: { id: firmId }, select: { name: true, plan: true } })
    : null;
  const bank = getBankTransferDetails();

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Llogaria u krijua</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {!firm || !bank ? (
            <p className="text-muted-foreground">
              S&apos;u gjetën detajet e kërkesës. Na kontakto direkt për të vazhduar.
            </p>
          ) : (
            <>
              <p className="text-muted-foreground">
                Për të aktivizuar <span className="font-medium text-foreground">{firm.name}</span>{" "}
                (paketa {PLAN_LABELS[firm.plan]} — {PLAN_PRICE_EUR[firm.plan]}), bëj një transfertë
                bankare me detajet e mëposhtme dhe përfshi referencën në përshkrimin e pagesës.
              </p>
              <dl className="space-y-2 rounded-lg border p-4">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Banka</dt>
                  <dd className="font-medium">{bank.bankName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Përfituesi</dt>
                  <dd className="font-medium">{bank.holder}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">IBAN</dt>
                  <dd className="font-medium">{bank.iban}</dd>
                </div>
                {bank.swift && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">SWIFT/BIC</dt>
                    <dd className="font-medium">{bank.swift}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Referenca</dt>
                  <dd className="font-medium">{firmId}</dd>
                </div>
              </dl>
              <p className="text-muted-foreground">
                Sapo të konfirmojmë pagesën, do të mund të kyçesh me email-in dhe fjalëkalimin që
                zgjodhe.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
