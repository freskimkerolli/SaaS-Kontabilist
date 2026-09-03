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

// Publike (NEXT_PUBLIC_) sepse ID-të e çmimit duhen edhe në checkout overlay në browser — nuk janë sekrete.
const PLAN_ENV_KEYS: Record<Plan, Record<BillingInterval, string>> = {
  STARTER: {
    month: "NEXT_PUBLIC_PADDLE_PRICE_STARTER",
    year: "NEXT_PUBLIC_PADDLE_PRICE_STARTER_YEARLY",
  },
  PROFESSIONAL: {
    month: "NEXT_PUBLIC_PADDLE_PRICE_PROFESSIONAL",
    year: "NEXT_PUBLIC_PADDLE_PRICE_PROFESSIONAL_YEARLY",
  },
  ENTERPRISE: {
    month: "NEXT_PUBLIC_PADDLE_PRICE_ENTERPRISE",
    year: "NEXT_PUBLIC_PADDLE_PRICE_ENTERPRISE_YEARLY",
  },
};

export function getPaddlePriceId(plan: Plan, interval: BillingInterval = "month"): string | null {
  return process.env[PLAN_ENV_KEYS[plan][interval]] ?? null;
}

export function getPlanFromPaddlePriceId(priceId: string): { plan: Plan; interval: BillingInterval } | null {
  for (const plan of PLAN_OPTIONS) {
    for (const interval of ["month", "year"] as BillingInterval[]) {
      if (getPaddlePriceId(plan, interval) === priceId) return { plan, interval };
    }
  }
  return null;
}
