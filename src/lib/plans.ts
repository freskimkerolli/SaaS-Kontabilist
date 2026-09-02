export type Plan = "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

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

// Publike (NEXT_PUBLIC_) sepse ID-të e çmimit duhen edhe në checkout overlay në browser — nuk janë sekrete.
const PLAN_ENV_KEYS: Record<Plan, string> = {
  STARTER: "NEXT_PUBLIC_PADDLE_PRICE_STARTER",
  PROFESSIONAL: "NEXT_PUBLIC_PADDLE_PRICE_PROFESSIONAL",
  ENTERPRISE: "NEXT_PUBLIC_PADDLE_PRICE_ENTERPRISE",
};

export function getPaddlePriceId(plan: Plan): string | null {
  return process.env[PLAN_ENV_KEYS[plan]] ?? null;
}

export function getPlanFromPaddlePriceId(priceId: string): Plan | null {
  for (const plan of PLAN_OPTIONS) {
    if (getPaddlePriceId(plan) === priceId) return plan;
  }
  return null;
}
