import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { PLAN_LABELS, PLAN_OPTIONS, PLAN_PRICE_CENTS, type Plan } from "@/lib/plans";

const PAYMENT_PROBLEM_STATUSES = ["past_due", "unpaid", "incomplete", "incomplete_expired"];
const DAY_MS = 24 * 60 * 60 * 1000;

function formatEur(cents: number) {
  return new Intl.NumberFormat("sq-AL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(
    cents / 100
  );
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-1 py-1">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-heading text-2xl font-bold tabular-nums">{value}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * DAY_MS);
}

function monthsAgo(months: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - months, 1);
}

const MONTH_SHORT = ["Jan", "Shk", "Mar", "Pri", "Maj", "Qer", "Kor", "Gsh", "Sht", "Tet", "Nën", "Dhj"];

/** Numri i studiove të reja për secilin nga 12 muajt e fundit (përfshirë muajin aktual). */
function monthlyCounts(dates: Date[]) {
  const start = monthsAgo(11);
  const buckets = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: MONTH_SHORT[d.getMonth()], year: d.getFullYear(), count: 0 };
  });
  for (const date of dates) {
    const bucket = buckets.find((b) => b.key === `${date.getFullYear()}-${date.getMonth()}`);
    if (bucket) bucket.count++;
  }
  return buckets;
}

/** Grafik me kolona — një seri, një ngjyrë; vlera shfaqet në hover dhe në tabelën për lexues ekrani. */
function GrowthChart({ data }: { data: ReturnType<typeof monthlyCounts> }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const peak = data.reduce((best, d) => (d.count > best.count ? d : best), data[0]);
  return (
    <div>
      <div className="flex h-36 items-end gap-0.5 border-b border-border/70" aria-hidden>
        {data.map((d) => (
          <div key={d.key} className="group relative flex h-full flex-1 flex-col justify-end">
            <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-popover px-2 py-1 text-xs text-popover-foreground shadow ring-1 ring-foreground/10 group-hover:block">
              {d.label} {d.year}: {d.count}
            </span>
            {d === peak && d.count > 0 && (
              <span className="mb-1 text-center text-xs tabular-nums text-muted-foreground group-hover:invisible">
                {d.count}
              </span>
            )}
            <div
              className="mx-auto w-full max-w-7 rounded-t-[4px] bg-primary/80 transition-colors group-hover:bg-primary"
              style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count > 0 ? 3 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-[11px] text-muted-foreground" aria-hidden>
        {data.map((d) => (
          <span key={d.key} className="flex-1 text-center">
            {d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Studio të reja sipas muajit</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">
                {d.label} {d.year}
              </th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export async function PlatformStats() {
  const since30 = daysAgo(30);

  const [
    firmsByPlan,
    totalFirms,
    newFirms30,
    paymentProblems,
    pendingBankTransfers,
    totalClients,
    accountants,
    clientUsers,
    totalDocuments,
    documents30,
    firmsWithUsage,
    activeTrials,
    activeFirms7,
    firmCreatedDates,
  ] = await Promise.all([
    // Studiot në provë nuk paguajnë — nuk hyjnë te të ardhurat.
    prisma.firm.groupBy({
      by: ["plan"],
      where: { active: true, OR: [{ subscriptionStatus: null }, { subscriptionStatus: { not: "trialing" } }] },
      _count: { _all: true },
    }),
    prisma.firm.count(),
    prisma.firm.count({ where: { createdAt: { gte: since30 } } }),
    prisma.firm.count({ where: { subscriptionStatus: { in: PAYMENT_PROBLEM_STATUSES } } }),
    prisma.firm.count({ where: { subscriptionStatus: "pending_bank_transfer" } }),
    prisma.client.count(),
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.document.count(),
    prisma.document.count({ where: { uploadedAt: { gte: since30 } } }),
    prisma.firm.findMany({
      where: { active: true },
      select: { id: true, name: true, plan: true, clientLimit: true, _count: { select: { clients: true } } },
    }),
    prisma.firm.count({ where: { active: true, subscriptionStatus: "trialing" } }),
    prisma.firm.count({ where: { users: { some: { lastLoginAt: { gte: daysAgo(7) } } } } }),
    prisma.firm.findMany({ where: { createdAt: { gte: monthsAgo(11) } }, select: { createdAt: true } }),
  ]);

  const growth = monthlyCounts(firmCreatedDates.map((f) => f.createdAt));

  const activeByPlan = Object.fromEntries(PLAN_OPTIONS.map((p) => [p, 0])) as Record<Plan, number>;
  for (const row of firmsByPlan) activeByPlan[row.plan] = row._count._all;
  const payingFirms = PLAN_OPTIONS.reduce((sum, p) => sum + activeByPlan[p], 0);
  const mrrCents = PLAN_OPTIONS.reduce((sum, p) => sum + activeByPlan[p] * PLAN_PRICE_CENTS[p], 0);

  const nearLimit = firmsWithUsage
    .filter((f) => f.clientLimit > 0 && f._count.clients / f.clientLimit >= 0.8)
    .sort((a, b) => b._count.clients / b.clientLimit - a._count.clients / a.clientLimit);

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Të ardhura mujore (vlerësim)" value={formatEur(mrrCents)} hint={`${formatEur(mrrCents * 12)} në vit`} />
        <Stat
          label="Studio që paguajnë"
          value={`${payingFirms} / ${totalFirms}`}
          hint={`${activeTrials} në provë falas · ${totalFirms - payingFirms - activeTrials} joaktive`}
        />
        <Stat label="Studio të reja (30 ditë)" value={newFirms30} hint={`${activeFirms7} studio aktive këtë javë`} />
        <Stat
          label="Kërkojnë vëmendje"
          value={paymentProblems + pendingBankTransfers}
          hint={`${paymentProblems} me pagesë të vonuar · ${pendingBankTransfers} presin transfertë`}
        />
        <Stat label="Klientë gjithsej" value={totalClients} />
        <Stat label="Kontabilistë (staf)" value={accountants} />
        <Stat label="Llogari klientësh" value={clientUsers} />
        <Stat label="Dokumente" value={totalDocuments} hint={`${documents30} në 30 ditët e fundit`} />
      </div>

      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-sm">Studio të reja sipas muajit — 12 muajt e fundit</CardTitle>
        </CardHeader>
        <CardContent>
          <GrowthChart data={growth} />
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm">Studio që paguajnë, sipas paketës</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {PLAN_OPTIONS.map((p) => {
              const pct = payingFirms ? (activeByPlan[p] / payingFirms) * 100 : 0;
              return (
                <div key={p} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{PLAN_LABELS[p]}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {activeByPlan[p]} · {formatEur(activeByPlan[p] * PLAN_PRICE_CENTS[p])}/muaj
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted">
                    <div className="h-1.5 rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm">Afër limitit të klientëve (≥80%)</CardTitle>
          </CardHeader>
          <CardContent>
            {nearLimit.length === 0 ? (
              <p className="text-sm text-muted-foreground">Asnjë studio afër limitit.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {nearLimit.slice(0, 6).map((f) => (
                  <li key={f.id} className="flex justify-between">
                    <span>{f.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {f._count.clients} / {f.clientLimit} · {PLAN_LABELS[f.plan]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
