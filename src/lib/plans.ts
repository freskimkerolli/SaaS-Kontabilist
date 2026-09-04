export type Plan = "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
export type BillingInterval = "month" | "year";

export const PLAN_OPTIONS: Plan[] = ["STARTER", "PROFESSIONAL", "ENTERPRISE"];

export const PLAN_LIMITS: Record<Plan, number> = {
  STARTER: 25,
  PROFESSIONAL: 100,
  ENTERPRISE: 300,
};

export const PLAN_STAFF_LIMIT: Record<Plan, number> = {
  STARTER: 2,
  PROFESSIONAL: 5,
  ENTERPRISE: 15,
};

export const PLAN_LABELS: Record<Plan, string> = {
  STARTER: "Starter",
  PROFESSIONAL: "Professional",
  ENTERPRISE: "Enterprise",
};

export const PLAN_PRICE_EUR: Record<Plan, string> = {
  STARTER: "€39/muaj",
  PROFESSIONAL: "€79/muaj",
  ENTERPRISE: "€149/muaj",
};

export const PLAN_PRICE_CENTS: Record<Plan, number> = {
  STARTER: 3900,
  PROFESSIONAL: 7900,
  ENTERPRISE: 14900,
};

// Çmimi vjetor = 10 muaj (2 muaj falas) — zbritje standarde SaaS.
export const PLAN_PRICE_CENTS_YEARLY: Record<Plan, number> = {
  STARTER: PLAN_PRICE_CENTS.STARTER * 10,
  PROFESSIONAL: PLAN_PRICE_CENTS.PROFESSIONAL * 10,
  ENTERPRISE: PLAN_PRICE_CENTS.ENTERPRISE * 10,
};

// Checkout-i tani është plotësisht server-side (Stripe Checkout Session + redirect), kështu që
// ID-të e çmimit s'kanë nevojë të jenë NEXT_PUBLIC_ — s'shkojnë kurrë te browser-i drejtpërdrejt.
const PLAN_ENV_KEYS: Record<Plan, Record<BillingInterval, string>> = {
  STARTER: {
    month: "STRIPE_PRICE_STARTER_MONTH",
    year: "STRIPE_PRICE_STARTER_YEAR",
  },
  PROFESSIONAL: {
    month: "STRIPE_PRICE_PROFESSIONAL_MONTH",
    year: "STRIPE_PRICE_PROFESSIONAL_YEAR",
  },
  ENTERPRISE: {
    month: "STRIPE_PRICE_ENTERPRISE_MONTH",
    year: "STRIPE_PRICE_ENTERPRISE_YEAR",
  },
};

export function formatPlanPrice(plan: Plan, interval: BillingInterval): string {
  const cents = interval === "month" ? PLAN_PRICE_CENTS[plan] : PLAN_PRICE_CENTS_YEARLY[plan];
  return `€${(cents / 100).toFixed(2)}`;
}

export function getStripePriceId(plan: Plan, interval: BillingInterval = "month"): string | null {
  return process.env[PLAN_ENV_KEYS[plan][interval]] ?? null;
}

export function getPlanFromStripePriceId(priceId: string): { plan: Plan; interval: BillingInterval } | null {
  for (const plan of PLAN_OPTIONS) {
    for (const interval of ["month", "year"] as BillingInterval[]) {
      if (getStripePriceId(plan, interval) === priceId) return { plan, interval };
    }
  }
  return null;
}
