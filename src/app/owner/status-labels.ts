export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  active: "Aktiv (Stripe)",
  trialing: "Në provë falas",
  trial_expired: "Prova skadoi",
  past_due: "Pagesë e vonuar",
  canceled: "Anuluar",
  unpaid: "Papaguar",
  incomplete: "I papërfunduar",
  incomplete_expired: "Skaduar",
  pending_bank_transfer: "Pritet transfertë bankare",
  pending_checkout: "Pagesë me kartë e papërfunduar",
  bank_transfer: "Transfertë bankare",
};

export const NEUTRAL_SUBSCRIPTION_STATUSES = new Set(["active", "trialing", "bank_transfer"]);
export const PENDING_SUBSCRIPTION_STATUSES = new Set(["pending_bank_transfer", "pending_checkout"]);
