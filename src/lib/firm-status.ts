export const TRIAL_DAYS = 14;

type FirmAccess = { active: boolean; subscriptionStatus: string | null; trialEndsAt: Date | null };

export function isTrialExpired(firm: FirmAccess, now = new Date()) {
  return firm.subscriptionStatus === "trialing" && !!firm.trialEndsAt && firm.trialEndsAt < now;
}

/** Studioja mund të përdoret: aktive dhe, nëse është në provë, prova s'ka skaduar. */
export function isFirmUsable(firm: FirmAccess, now = new Date()) {
  return firm.active && !isTrialExpired(firm, now);
}

export function trialDaysLeft(firm: { trialEndsAt: Date | null }, now = new Date()) {
  if (!firm.trialEndsAt) return null;
  return Math.max(0, Math.ceil((firm.trialEndsAt.getTime() - now.getTime()) / 86_400_000));
}
