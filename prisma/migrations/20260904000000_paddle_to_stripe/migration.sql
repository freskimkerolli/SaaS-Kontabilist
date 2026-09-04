-- Rename Paddle billing fields back to Stripe (card checkout provider switched from Paddle to Stripe)
ALTER TABLE "Firm" RENAME COLUMN "paddleCustomerId" TO "stripeCustomerId";
ALTER TABLE "Firm" RENAME COLUMN "paddleSubscriptionId" TO "stripeSubscriptionId";
