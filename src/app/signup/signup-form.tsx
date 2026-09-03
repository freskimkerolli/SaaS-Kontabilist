"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { prepareCardCheckout, startSignup } from "@/lib/actions/billing";
import { PLAN_LABELS, PLAN_OPTIONS, PLAN_PRICE_EUR, type Plan } from "@/lib/plans";

type PaymentMethod = "card" | "bank_transfer";

export function SignupForm({ defaultPlan }: { defaultPlan: string }) {
  const [bankState, bankFormAction, bankPending] = useActionState(startSignup, { error: null });
  const [method, setMethod] = useState<PaymentMethod>("card");

  const [paddle, setPaddle] = useState<Paddle | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardPending, startCardTransition] = useTransition();

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
    if (!token) return;
    initializePaddle({
      token,
      environment: process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? "production" : "sandbox",
    }).then((instance) => {
      if (instance) setPaddle(instance);
    });
  }, []);

  function handleCardSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCardError(null);
    const formData = new FormData(e.currentTarget);

    startCardTransition(async () => {
      const result = await prepareCardCheckout(formData);
      if (result.error || !result.checkout) {
        setCardError(result.error ?? "Gabim i papritur.");
        return;
      }
      if (!paddle) {
        setCardError("Pagesa nuk është gati ende. Provo përsëri pas pak sekondash.");
        return;
      }

      const { priceId, customData } = result.checkout;
      paddle.Checkout.open({
        items: [{ priceId, quantity: 1 }],
        customer: { email: customData.adminEmail },
        customData,
        settings: {
          successUrl: `${window.location.origin}/signup/success?email=${encodeURIComponent(customData.adminEmail)}`,
          allowedPaymentMethods: ["card", "paypal", "apple_pay", "saved_payment_methods"],
        },
      });
    });
  }

  const error = method === "card" ? cardError : bankState.error;
  const pending = method === "card" ? cardPending : bankPending;

  return (
    <form
      action={method === "bank_transfer" ? bankFormAction : undefined}
      onSubmit={method === "card" ? handleCardSubmit : undefined}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label>Mënyra e pagesës</Label>
        <Tabs value={method} onValueChange={(value) => setMethod(value as PaymentMethod)}>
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
        <p className="text-xs text-muted-foreground">
          {method === "card"
            ? "Do të hapet pagesa e sigurt e Paddle. Llogaria aktivizohet automatikisht sapo pagesa konfirmohet."
            : "Krijo llogarinë tani dhe bëj transfertën sipas detajeve që të shfaqen. Llogaria aktivizohet sapo të konfirmojmë pagesën."}
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="plan">Paketa</Label>
        <Select name="plan" defaultValue={defaultPlan}>
          <SelectTrigger id="plan" className="w-full">
            <SelectValue>
              {(value: Plan) => `${PLAN_LABELS[value]} — ${PLAN_PRICE_EUR[value]}`}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PLAN_OPTIONS.map((plan) => (
              <SelectItem key={plan} value={plan}>
                {PLAN_LABELS[plan]} — {PLAN_PRICE_EUR[plan]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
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
        <Input id="adminEmail" name="adminEmail" type="email" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="adminPassword">Fjalëkalimi</Label>
        <Input id="adminPassword" name="adminPassword" type="password" required minLength={6} />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending
          ? "Duke krijuar llogarinë..."
          : method === "card"
            ? "Vazhdo te pagesa"
            : "Krijo llogarinë"}
      </Button>
    </form>
  );
}
