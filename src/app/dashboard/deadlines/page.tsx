import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { DEADLINE_KIND_LABELS, daysUntil, getTaxDeadlines } from "@/lib/tax-deadlines";

function loadDeadlines() {
  const now = new Date();
  const until = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
  return { now, deadlines: getTaxDeadlines(now, until) };
}

export default async function DeadlinesPage() {
  const admin = await requireAdmin();
  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  const { now, deadlines } = loadDeadlines();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">Afatet tatimore</h1>
        <p className="text-sm text-muted-foreground">
          Afatet e ATK-së për 3 muajt e ardhshëm.{" "}
          {firm.plan === "STARTER"
            ? "Me paketën Professional merr edhe kujtesë me email 7 ditë dhe 1 ditë para secilit afat."
            : "Do të marrësh kujtesë me email 7 ditë dhe 1 ditë para secilit afat."}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="size-4" />
            Në vijim
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y p-0">
          {deadlines.map((d) => {
            const days = daysUntil(d.dueDate, now);
            return (
              <div key={d.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-0.5 w-20 justify-center">
                    {DEADLINE_KIND_LABELS[d.kind]}
                  </Badge>
                  <div>
                    <p className="font-medium">{d.title}</p>
                    <p className="text-sm text-muted-foreground">{d.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium tabular-nums">
                    {d.dueDate.toLocaleDateString("sq-AL", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                  <Badge variant={days <= 3 ? "destructive" : days <= 7 ? "default" : "secondary"}>
                    {days === 0 ? "Sot" : days === 1 ? "Nesër" : `Pas ${days} ditësh`}
                  </Badge>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Afatet llogariten sipas rregullave të përgjithshme të ATK-së; kur bien në fundjavë kalojnë në
        ditën e parë të punës. Për raste të veçanta (p.sh. festat zyrtare) verifiko në atk-ks.org.
      </p>
    </div>
  );
}
