-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('OWNER', 'MEMBER');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "staffRole" "StaffRole" NOT NULL DEFAULT 'OWNER';
