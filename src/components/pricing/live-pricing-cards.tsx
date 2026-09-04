"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { changeSubscriptionPlan, startSignup, startStripeCheckout } from "@/lib/actions/billing";
import { formatPlanPrice, type BillingInterval, type Plan } from "@/lib/plans";
import type { Tier } from "@/lib/pricing-tiers";

export type ResolvedTier = Tier & { priceId: { month: string | null; year: string | null } };

interface LivePricingCardsProps {
  tiers: ResolvedTier[];
  prefillEmail?: string;
  isAdmin: boolean;
  isFirmOwner: boolean;
  hasActiveSubscription: boolean;
  currentPlan?: Plan | null;
}

export function LivePricingCards({
  tiers,
  prefillEmail,
  isAdmin,
  isFirmOwner,
  hasActiveSubscription,
  currentPlan,
}: LivePricingCardsProps) {
  const router = useRouter();
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [signupTier, setSignupTier] = useState<ResolvedTier | null>(null);
  const [signupMethod, setSignupMethod] = useState<"card" | "bank_transfer">("card");
  const [cardState, cardFormAction, cardPending] = useActionState(startStripeCheckout, { error: null });
  const [bankState, bankFormAction, bankPending] = useActionState(startSignup, { error: null });

  function priceIdFor(tier: ResolvedTier) {
    return interval === "month" ? tier.priceId.month : tier.priceId.year;
  }

  function handleSubscribe(tier: ResolvedTier) {
    setError(null);
    setNotice(null);
    const priceId = priceIdFor(tier);
    if (!priceId) {
      setError("Kjo paketë s'ofrohet ende me këtë cikël faturimi.");
      return;
    }

    if (isAdmin && hasActiveSubscription) {
      if (!isFirmOwner) {
        setError("Vetëm pronari i studios mund të ndryshojë paketën e faturimit.");
        return;
      }
      if (tier.plan === currentPlan) {
        setNotice("Kjo është paketa jote aktuale.");
        return;
      }
      startTransition(async () => {
        const result = await changeSubscriptionPlan(tier.plan, interval);
        if (result.error) setError(result.error);
        else {
          setNotice(`Paketa u ndryshua në ${tier.name}. Mund të duhen pak sekonda deri të pasqyrohet.`);
          router.refresh();
        }
      });
      return;
    }

    if (isAdmin && !hasActiveSubscription) {
      setError(
        "Studio jote nuk ka abonim me kartë krediti (p.sh. është regjistruar me transfertë bankare). Kontakto pronarin e platformës për ndryshim pakete."
      );
      return;
    }

    setSignupTier(tier);
    setSignupMethod("card");
  }

  return (
    <div className="space-y-8">
      {error && <p className="rounded-md bg-destructive/10 p-3 text-center text-sm text-destructive">{error}</p>}
      {notice && <p className="rounded-md bg-emerald-500/10 p-3 text-center text-sm text-emerald-700">{notice}</p>}

      <div className="flex justify-center">
        <Tabs value={interval} onValueChange={(v) => setInterval(v as BillingInterval)}>
          <TabsList>
            <TabsTrigger value="month">Mujore</TabsTrigger>
            <TabsTrigger value="year">Vjetore (2 muaj falas)</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {tiers.map((tier) => {
          const recommended = tier.plan === "PROFESSIONAL";
          const priceId = priceIdFor(tier);
          const isCurrent = isAdmin && hasActiveSubscription && tier.plan === currentPlan;

          return (
            <Card
              key={tier.plan}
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
                <CardTitle className="text-lg">{tier.name}</CardTitle>
                <p className="text-sm text-muted-foreground">{tier.description}</p>
                <p className="text-3xl font-semibold tracking-tight">
                  {formatPlanPrice(tier.plan, interval)}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    /{interval === "month" ? "muaj" : "vit"}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">+ TVSH, sipas vendit tënd (llogaritet te pagesa)</p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Check className="size-4 shrink-0 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  className={cn(
                    "mt-auto",
                    recommended && !isCurrent && "bg-gradient-to-r from-indigo-500 to-violet-600 text-white hover:opacity-90"
                  )}
                  variant={recommended && !isCurrent ? undefined : "outline"}
                  disabled={pending || isCurrent || !priceId}
                  onClick={() => handleSubscribe(tier)}
                >
                  {isCurrent ? "Paketa aktuale" : "Subscribe"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={signupTier !== null} onOpenChange={(open) => !open && setSignupTier(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Krijo llogarinë — {signupTier?.name}</DialogTitle>
            <DialogDescription>
              {signupMethod === "card"
                ? "Do të hapesh te pagesa e sigurt e Stripe. Llogaria aktivizohet automatikisht sapo pagesa konfirmohet."
                : "Krijo llogarinë tani dhe bëj transfertën sipas detajeve që të shfaqen. Llogaria aktivizohet sapo të konfirmojmë pagesën."}
            </DialogDescription>
          </DialogHeader>

          <Tabs value={signupMethod} onValueChange={(v) => setSignupMethod(v as typeof signupMethod)}>
            <TabsList className="h-11 w-full bg-muted p-1">
              <TabsTrigger
                value="card"
                className="font-semibold text-foreground/70 data-active:bg-indigo-600 data-active:text-white data-active:shadow-md dark:data-active:bg-indigo-600"
              >
                Kartë krediti
              </TabsTrigger>
              <TabsTrigger
                value="bank_transfer"
                className="font-semibold text-foreground/70 data-active:bg-indigo-600 data-active:text-white data-active:shadow-md dark:data-active:bg-indigo-600"
              >
                Transfertë bankare
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {signupMethod === "card" ? (
            <form action={cardFormAction} className="space-y-3">
              <input type="hidden" name="plan" value={signupTier?.plan ?? ""} />
              <input type="hidden" name="interval" value={interval} />
              <div className="space-y-2">
                <Label htmlFor="firmName">Emri i studios kontabël</Label>
                <Input id="firmName" name="firmName" placeholder="p.sh. Studio ABC" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminName">Emri yt</Label>
                <Input id="adminName" name="adminName" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminEmail">Email për kyçje</Label>
                <Input
                  id="adminEmail"
                  name="adminEmail"
                  type="email"
                  defaultValue={prefillEmail}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminPassword">Fjalëkalimi</Label>
                <Input id="adminPassword" name="adminPassword" type="password" required minLength={6} />
              </div>
              {cardState.error && <p className="text-sm text-destructive">{cardState.error}</p>}
              <DialogFooter>
                <Button type="submit" className="w-full" disabled={cardPending}>
                  {cardPending ? "Duke përgatitur..." : "Vazhdo te pagesa"}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <form action={bankFormAction} className="space-y-3">
              <input type="hidden" name="plan" value={signupTier?.plan ?? ""} />
              <div className="space-y-2">
                <Label htmlFor="bt-firmName">Emri i studios kontabël</Label>
                <Input id="bt-firmName" name="firmName" placeholder="p.sh. Studio ABC" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bt-adminName">Emri yt</Label>
                <Input id="bt-adminName" name="adminName" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bt-adminEmail">Email për kyçje</Label>
                <Input
                  id="bt-adminEmail"
                  name="adminEmail"
                  type="email"
                  defaultValue={prefillEmail}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bt-adminPassword">Fjalëkalimi</Label>
                <Input id="bt-adminPassword" name="adminPassword" type="password" required minLength={6} />
              </div>
              {bankState.error && <p className="text-sm text-destructive">{bankState.error}</p>}
              <DialogFooter>
                <Button type="submit" className="w-full" disabled={bankPending}>
                  {bankPending ? "Duke krijuar llogarinë..." : "Krijo llogarinë"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
