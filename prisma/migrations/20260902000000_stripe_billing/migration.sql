-- AlterTable
ALTER TABLE "Firm" ADD COLUMN     "stripeCustomerId" TEXT,
ADD COLUMN     "stripeSubscriptionId" TEXT,
ADD COLUMN     "subscriptionStatus" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Firm_stripeCustomerId_key" ON "Firm"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Firm_stripeSubscriptionId_key" ON "Firm"("stripeSubscriptionId");
