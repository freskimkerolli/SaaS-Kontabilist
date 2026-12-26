// Kalendari i afateve tatimore në Kosovë (ATK). Rregullat e përgjithshme:
//  - TVSH: deklarimi dhe pagesa deri më 20 të muajit pasues.
//  - Paga (tatimi në burim + kontributet pensionale): deri më 15 të muajit pasues.
//  - Pagesat paradhënie tremujore (tatimi në fitim / tatimi personal): deri më 15 të muajit pas tremujorit.
//  - Deklarata vjetore (fitim / të ardhura personale): deri më 31 mars të vitit pasues.
// Kur afati bie të shtunë ose të dielë, kalon në ditën e parë të punës.
// Verifikoji periodikisht me atk-ks.org — ndryshimet ligjore përditësohen vetëm këtu.

export type DeadlineKind = "VAT" | "PAYROLL" | "QUARTERLY" | "ANNUAL";

export type TaxDeadline = {
  /** Çelës unik, p.sh. "VAT:2026-10" — përdoret për të mos dërguar kujtesë dy herë. */
  key: string;
  kind: DeadlineKind;
  title: string;
  description: string;
  dueDate: Date;
};

export const DEADLINE_KIND_LABELS: Record<DeadlineKind, string> = {
  VAT: "TVSH",
  PAYROLL: "Pagat",
  QUARTERLY: "Tremujori",
  ANNUAL: "Vjetore",
};

const MONTHS = [
  "janar", "shkurt", "mars", "prill", "maj", "qershor",
  "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor",
];

function nextBusinessDay(date: Date) {
  const d = new Date(date);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d;
}

function due(year: number, monthIndex: number, day: number) {
  // Ora 23:59 — afati vlen gjithë ditën.
  return nextBusinessDay(new Date(year, monthIndex, day, 23, 59, 0));
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Të gjitha afatet që bien brenda [from, to]. */
export function getTaxDeadlines(from: Date, to: Date): TaxDeadline[] {
  const out: TaxDeadline[] = [];
  // Periudha e raportimit (muaji paraardhës) fillon një muaj para `from`.
  const cursor = new Date(from.getFullYear(), from.getMonth() - 1, 1);
  const end = new Date(to.getFullYear(), to.getMonth(), 1);

  while (cursor <= end) {
    const y = cursor.getFullYear();
    const m = cursor.getMonth(); // muaji i raportuar
    const periodLabel = `${MONTHS[m]} ${y}`;
    const periodKey = `${y}-${pad(m + 1)}`;

    out.push({
      key: `VAT:${periodKey}`,
      kind: "VAT",
      title: `Deklarata e TVSH-së — ${periodLabel}`,
      description: "Deklarimi dhe pagesa e TVSH-së për muajin e kaluar.",
      dueDate: due(y, m + 1, 20),
    });
    out.push({
      key: `PAYROLL:${periodKey}`,
      kind: "PAYROLL",
      title: `Tatimi në paga dhe kontributet — ${periodLabel}`,
      description: "Tatimi në burim mbi pagat dhe kontributet pensionale (Trusti).",
      dueDate: due(y, m + 1, 15),
    });

    if (m % 3 === 2) {
      const quarter = Math.floor(m / 3) + 1;
      out.push({
        key: `QUARTERLY:${y}-Q${quarter}`,
        kind: "QUARTERLY",
        title: `Pagesa tremujore — TM${quarter} ${y}`,
        description: "Pagesa paradhënie e tatimit në fitim / tatimit personal në të ardhura.",
        dueDate: due(y, m + 1, 15),
      });
    }

    if (m === 2) {
      out.push({
        key: `ANNUAL:${y - 1}`,
        kind: "ANNUAL",
        title: `Deklarata vjetore — ${y - 1}`,
        description: "Deklarata vjetore e tatimit në fitim dhe e të ardhurave personale.",
        dueDate: due(y, 2, 31),
      });
    }

    cursor.setMonth(cursor.getMonth() + 1);
  }

  return out
    .filter((d) => d.dueDate >= from && d.dueDate <= to)
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
}

export function daysUntil(date: Date, now = new Date()) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDue = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86_400_000);
}
