"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { initializePaddle, type Paddle } from "@paddle/paddle-js";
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
import { changeSubscriptionPlan, prepareCardCheckout } from "@/lib/actions/billing";
import type { BillingInterval, Plan } from "@/lib/plans";
import type { Tier } from "@/lib/pricing-tiers";

export type ResolvedTier = Tier & { priceId: { month: string | null; year: string | null } };

interface LivePricingCardsProps {
  tiers: ResolvedTier[];
  country?: string;
  prefillEmail?: string;
  isAdmin: boolean;
  isFirmOwner: boolean;
  hasActiveSubscription: boolean;
  currentPlan?: Plan | null;
}

type PriceMap = Record<string, string>;

export function LivePricingCards({
  tiers,
  country,
  prefillEmail,
  isAdmin,
  isFirmOwner,
  hasActiveSubscription,
  currentPlan,
}: LivePricingCardsProps) {
  const router = useRouter();
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [paddle, setPaddle] = useState<Paddle | null>(null);
  const [prices, setPrices] = useState<PriceMap>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [signupTier, setSignupTier] = useState<ResolvedTier | null>(null);
  const [signupError, setSignupError] = useState<string | null>(null);
  const [signupPending, setSignupPending] = useState(false);

  // Mos e vendos kurrë mjedisin në heshtje — dështo qartë nëse env var mungon, që të mos xhirojmë
  // kundrejt llogarisë së gabuar të Paddle.
  const paddleEnv = process.env.NEXT_PUBLIC_PADDLE_ENV;
  const paddleToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  const envError =
    paddleEnv !== "production" && paddleEnv !== "sandbox"
      ? "NEXT_PUBLIC_PADDLE_ENV mungon ose ka vlerë të pavlefshme."
      : !paddleToken
        ? "NEXT_PUBLIC_PADDLE_CLIENT_TOKEN mungon."
        : null;

  useEffect(() => {
    if (envError || !paddleToken) return;
    initializePaddle({
      token: paddleToken,
      environment: paddleEnv as "production" | "sandbox",
    }).then((instance) => {
      if (instance) setPaddle(instance);
    });
  }, [envError, paddleEnv, paddleToken]);

  useEffect(() => {
    if (!paddle) return;
    const items = tiers
      .map((t) => (interval === "month" ? t.priceId.month : t.priceId.year))
      .filter((id): id is string => Boolean(id))
      .map((priceId) => ({ priceId, quantity: 1 }));
    if (items.length === 0) return;

    paddle
      .PricePreview({
        items,
        ...(country ? { address: { countryCode: country } } : {}),
      })
      .then((res) => {
        const map: PriceMap = {};
        for (const lineItem of res.data.details.lineItems) {
          map[lineItem.price.id] = lineItem.formattedTotals.total;
        }
        setPrices(map);
      })
      .catch(() => setError("S'u arrit të merren çmimet nga Paddle. Provo përsëri."));
  }, [paddle, interval, country, tiers]);

  function priceIdFor(tier: ResolvedTier) {
    return interval === "month" ? tier.priceId.month : tier.priceId.year;
  }

  function openCheckout(priceId: string, customData: Record<string, string>, email: string) {
    if (!paddle) return;
    paddle.Checkout.open({
      items: [{ priceId, quantity: 1 }],
      customer: { email },
      customData,
      settings: {
        displayMode: "overlay",
        variant: "one-page",
        successUrl: `${window.location.origin}/welcome?email=${encodeURIComponent(email)}`,
      },
    });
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
    setSignupError(null);
  }

  function handleSignupSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!signupTier) return;
    const priceId = priceIdFor(signupTier);
    if (!priceId || !paddle) {
      setSignupError("Pagesa nuk është gati ende. Provo përsëri pas pak sekondash.");
      return;
    }

    const formData = new FormData(e.currentTarget);
    formData.set("plan", signupTier.plan);
    formData.set("interval", interval);

    setSignupPending(true);
    setSignupError(null);
    prepareCardCheckout(formData).then((result) => {
      setSignupPending(false);
      if (result.error || !result.checkout) {
        setSignupError(result.error ?? "Gabim i papritur.");
        return;
      }
      const { customData } = result.checkout;
      setSignupTier(null);
      openCheckout(priceId, customData, customData.adminEmail);
    });
  }

  return (
    <div className="space-y-8">
      {envError && (
        <p className="rounded-md bg-destructive/10 p-3 text-center text-sm text-destructive">{envError}</p>
      )}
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
          const formattedPrice = priceId ? prices[priceId] : null;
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
                  {formattedPrice ?? "…"}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    /{interval === "month" ? "muaj" : "vit"}
                  </span>
                </p>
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
              Do të hapet pagesa e sigurt e Paddle. Llogaria aktivizohet automatikisht sapo pagesa konfirmohet.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSignupSubmit} className="space-y-3">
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
            {signupError && <p className="text-sm text-destructive">{signupError}</p>}
            <DialogFooter>
              <Button type="submit" className="w-full" disabled={signupPending}>
                {signupPending ? "Duke përgatitur..." : "Vazhdo te pagesa"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
