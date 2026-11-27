import Link from "next/link";
import { Check, Clock, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { MarketingHeader } from "@/components/marketing-header";
import { LivePricingCards, type ResolvedTier } from "@/components/pricing/live-pricing-cards";
import { getCurrentUser, isFirmOwner } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getStripePriceId, PLAN_LABELS, PLAN_OPTIONS, PLAN_STAFF_LIMIT, type Plan } from "@/lib/plans";
import { TIERS } from "@/lib/pricing-tiers";

type Cell =
  | { type: "check" }
  | { type: "cross" }
  | { type: "text"; value: string }
  | { type: "soon"; value?: string };

const check = (): Cell => ({ type: "check" });
const cross = (): Cell => ({ type: "cross" });
const text = (value: string): Cell => ({ type: "text", value });
const soon = (value?: string): Cell => ({ type: "soon", value });

const FEATURE_ROWS: { label: string; cells: Record<Plan, Cell> }[] = [
  {
    label: "Përdorues të stafit",
    cells: {
      STARTER: text(String(PLAN_STAFF_LIMIT.STARTER)),
      PROFESSIONAL: text(String(PLAN_STAFF_LIMIT.PROFESSIONAL)),
      ENTERPRISE: text(String(PLAN_STAFF_LIMIT.ENTERPRISE)),
    },
  },
  {
    label: "Portal për klientët",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Menaxhim klientësh",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Ngarkim dokumentesh",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Organizim dokumentesh",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Njoftime për klientët",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Kërkesa për dokumente",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Chat / komunikim",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Afate & detyra",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Fatura & pagesa",
    cells: { STARTER: text("Bazë"), PROFESSIONAL: text("Avancuar"), ENTERPRISE: text("Avancuar") },
  },
  {
    label: "Raporte",
    cells: { STARTER: text("Bazë"), PROFESSIONAL: text("Avancuara"), ENTERPRISE: text("Avancuara") },
  },
  {
    label: "Email automatik (kërkesa, kujtesa pagesash dhe afatesh)",
    cells: { STARTER: cross(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Leximi i faturave me AI",
    cells: { STARTER: cross(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Eksport faturash për Excel",
    cells: { STARTER: cross(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Kalendari i afateve tatimore",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Aplikacion për telefon (foto e faturës)",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Verifikim me dy hapa (2FA)",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "SMS/Viber njoftime",
    cells: { STARTER: cross(), PROFESSIONAL: soon(), ENTERPRISE: soon() },
  },
  {
    label: "Audit log",
    cells: { STARTER: cross(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Role & leje",
    cells: { STARTER: text("Bazë"), PROFESSIONAL: text("Avancuara"), ENTERPRISE: text("Avancuara") },
  },
  {
    label: "Backup automatik",
    cells: { STARTER: check(), PROFESSIONAL: check(), ENTERPRISE: check() },
  },
  {
    label: "Asistencë",
    cells: { STARTER: text("Email"), PROFESSIONAL: text("Prioritare"), ENTERPRISE: text("Prioritare") },
  },
  {
    label: "Personalizim",
    cells: { STARTER: cross(), PROFESSIONAL: cross(), ENTERPRISE: soon() },
  },
  {
    label: "API / integrime",
    cells: { STARTER: cross(), PROFESSIONAL: cross(), ENTERPRISE: soon() },
  },
];

function CellDisplay({ cell }: { cell: Cell }) {
  if (cell.type === "check") return <Check className="mx-auto size-4 text-emerald-600" />;
  if (cell.type === "cross") return <X className="mx-auto size-4 text-muted-foreground/40" />;
  if (cell.type === "text") return <span className="text-sm">{cell.value}</span>;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Clock className="size-3" />
      {cell.value ? `${cell.value} · Së shpejti` : "Së shpejti"}
    </span>
  );
}

export default async function PricingPage() {
  const user = await getCurrentUser();
  const isAdmin = user?.role === "ADMIN";
  let firmOwner = false;
  let hasActiveSubscription = false;
  let currentPlan: Plan | null = null;

  if (isAdmin && user?.firmId) {
    firmOwner = isFirmOwner(user);
    const firm = await prisma.firm.findUnique({
      where: { id: user.firmId },
      select: { plan: true, stripeSubscriptionId: true },
    });
    hasActiveSubscription = Boolean(firm?.stripeSubscriptionId);
    currentPlan = firm?.plan ?? null;
  }

  const resolvedTiers: ResolvedTier[] = TIERS.map((tier) => ({
    ...tier,
    priceId: {
      month: getStripePriceId(tier.plan, "month"),
      year: getStripePriceId(tier.plan, "year"),
    },
  }));

  return (
    <div className="min-h-screen bg-muted/30">
      <MarketingHeader />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-16">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">Paketat për studio kontabël</h1>
          <p className="text-muted-foreground">
            Zgjidh paketën sipas numrit të klientëve. Ndryshoje ose anuloje kur të duash.
          </p>
          {!user && (
            <p className="pt-2 text-sm">
              Ende po vendos?{" "}
              <Link href="/trial" className="font-medium text-primary underline underline-offset-2">
                Provo falas 14 ditë, pa kartë
              </Link>
            </p>
          )}
        </div>

        <LivePricingCards
          tiers={resolvedTiers}
          prefillEmail={user?.email ?? undefined}
          isAdmin={isAdmin}
          isFirmOwner={firmOwner}
          hasActiveSubscription={hasActiveSubscription}
          currentPlan={currentPlan}
        />

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-4 text-left font-medium text-muted-foreground">Veçoritë</th>
                  {PLAN_OPTIONS.map((plan) => (
                    <th
                      key={plan}
                      className={cn(
                        "p-4 text-center font-medium",
                        plan === "PROFESSIONAL" && "text-primary"
                      )}
                    >
                      {PLAN_LABELS[plan]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_ROWS.map((row) => (
                  <tr key={row.label} className="border-b last:border-0">
                    <td className="p-4 text-muted-foreground">{row.label}</td>
                    {PLAN_OPTIONS.map((plan) => (
                      <td key={plan} className="p-4 text-center">
                        <CellDisplay cell={row.cells[plan]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Ke tashmë llogari?{" "}
          <Link href="/login" className="underline hover:text-foreground">
            Kyçu
          </Link>
        </p>
      </div>
    </div>
  );
}
