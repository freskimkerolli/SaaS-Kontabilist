import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PLAN_LABELS, PLAN_LIMITS, PLAN_OPTIONS, PLAN_PRICE_EUR } from "@/lib/plans";

export function PlanCards() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {PLAN_OPTIONS.map((plan) => {
        const recommended = plan === "PROFESSIONAL";
        return (
          <Card
            key={plan}
            className={cn(
              "relative flex flex-col transition-transform",
              recommended
                ? "border-indigo-500/50 shadow-xl shadow-indigo-500/10 ring-2 ring-indigo-500/30 md:-translate-y-3"
                : "hover:-translate-y-1 hover:shadow-md"
            )}
          >
            <CardHeader className="space-y-2">
              {recommended && (
                <Badge className="w-fit gap-1 bg-gradient-to-r from-indigo-500 to-violet-600 text-white">
                  <Sparkles className="size-3" />
                  Më e popullarizuara
                </Badge>
              )}
              <CardTitle className="text-lg">{PLAN_LABELS[plan]}</CardTitle>
              <p className="text-3xl font-semibold tracking-tight">{PLAN_PRICE_EUR[plan]}</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Check className="size-4 text-emerald-600" />
                Deri në {PLAN_LIMITS[plan]} klientë
              </p>
              <Button
                render={<Link href={`/signup?plan=${plan}`} />}
                nativeButton={false}
                variant={recommended ? undefined : "outline"}
                className={cn(
                  "mt-auto",
                  recommended && "bg-gradient-to-r from-indigo-500 to-violet-600 text-white hover:opacity-90"
                )}
              >
                Fillo tani
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
