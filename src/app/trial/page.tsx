import Link from "next/link";
import { Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MarketingHeader } from "@/components/marketing-header";
import { PLAN_OPTIONS, type Plan } from "@/lib/plans";
import { TrialForm } from "./trial-form";

const BENEFITS = [
  "Të gjitha veçoritë e paketës që zgjedh",
  "Portal për klientët me ngarkim dokumentesh",
  "Leximi automatik i faturave me AI",
  "Kujtesa për afatet e TVSH-së dhe pagave",
];

export default async function TrialPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const defaultPlan: Plan = PLAN_OPTIONS.includes(plan as Plan) ? (plan as Plan) : "PROFESSIONAL";

  return (
    <div className="min-h-screen bg-muted/30">
      <MarketingHeader />
      <div className="mx-auto grid max-w-4xl gap-8 px-4 py-14 md:grid-cols-2 md:items-start">
        <div className="space-y-4 md:pt-6">
          <h1 className="text-3xl font-semibold tracking-tight">Provo Kontabilistin falas për 14 ditë</h1>
          <p className="text-muted-foreground">
            Pa kartë krediti, pa detyrim. Krijo studion tënde dhe shto klientët e parë sot.
          </p>
          <ul className="space-y-2 text-sm">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-center gap-2">
                <Check className="size-4 text-emerald-600" />
                {b}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            Dëshiron të paguash menjëherë?{" "}
            <Link href="/pricing" className="underline hover:text-foreground">
              Shiko paketat
            </Link>
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Krijo llogarinë provuese</CardTitle>
            <CardDescription>Gati për përdorim menjëherë.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrialForm defaultPlan={defaultPlan} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
