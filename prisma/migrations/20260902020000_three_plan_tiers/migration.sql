
-- AlterEnum
BEGIN;
CREATE TYPE "FirmPlan_new" AS ENUM ('STARTER', 'PROFESSIONAL', 'ENTERPRISE');
ALTER TABLE "public"."Firm" ALTER COLUMN "plan" DROP DEFAULT;
ALTER TABLE "Firm" ALTER COLUMN "plan" TYPE "FirmPlan_new" USING ("plan"::text::"FirmPlan_new");
ALTER TYPE "FirmPlan" RENAME TO "FirmPlan_old";
ALTER TYPE "FirmPlan_new" RENAME TO "FirmPlan";
DROP TYPE "public"."FirmPlan_old";
ALTER TABLE "Firm" ALTER COLUMN "plan" SET DEFAULT 'STARTER';
COMMIT;

-- AlterTable
ALTER TABLE "Firm" ALTER COLUMN "clientLimit" SET DEFAULT 25;

-- RenameIndex
ALTER INDEX "Firm_stripeCustomerId_key" RENAME TO "Firm_paddleCustomerId_key";

-- RenameIndex
ALTER INDEX "Firm_stripeSubscriptionId_key" RENAME TO "Firm_paddleSubscriptionId_key";

