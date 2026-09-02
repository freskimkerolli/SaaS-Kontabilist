-- Rename Stripe billing fields to Paddle (card checkout provider switched from Stripe to Paddle)
ALTER TABLE "Firm" RENAME COLUMN "stripeCustomerId" TO "paddleCustomerId";
ALTER TABLE "Firm" RENAME COLUMN "stripeSubscriptionId" TO "paddleSubscriptionId";
