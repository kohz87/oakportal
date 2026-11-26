
-- CreateEnum
CREATE TYPE "PublicHolidayProvider" AS ENUM ('DATA_GOV_SG_MOM');

-- CreateEnum
CREATE TYPE "MonitoringProfile" AS ENUM ('CORPORATE_TAX', 'CORPORATE_SECRETARIAL', 'NOMINEE_DIRECTOR');

-- CreateEnum
CREATE TYPE "DeadlineApplicabilityState" AS ENUM ('APPLICABLE', 'NOT_APPLICABLE', 'MISSING_INPUT');

-- CreateEnum
CREATE TYPE "FilingResponsibility" AS ENUM ('OAKCLOUD', 'CLIENT', 'EXTERNAL_PROVIDER', 'UNCONFIRMED');

-- CreateEnum
CREATE TYPE "ResponsibilitySource" AS ENUM ('PROJECTED', 'STAFF');

-- DropForeignKey
ALTER TABLE "Task" DROP CONSTRAINT "Task_assigneeUserId_fkey";

-- DropIndex
DROP INDEX "Task_workspaceId_assigneeUserId_idx";

-- AlterTable
ALTER TABLE "BusinessHoliday" DROP COLUMN "sourceProvider",
ADD COLUMN     "sourceProvider" "PublicHolidayProvider";

-- AlterTable
ALTER TABLE "ClientServiceDeadlineRule" DROP COLUMN "applicabilityState",
ADD COLUMN     "applicabilityState" "DeadlineApplicabilityState" NOT NULL DEFAULT 'MISSING_INPUT';

-- AlterTable
ALTER TABLE "DeadlineOccurrence" DROP COLUMN "filingResponsibility",
ADD COLUMN     "filingResponsibility" "FilingResponsibility",
DROP COLUMN "responsibilitySource",
ADD COLUMN     "responsibilitySource" "ResponsibilitySource";

-- AlterTable
ALTER TABLE "ServiceVariant" DROP COLUMN "monitoringProfiles",
ADD COLUMN     "monitoringProfiles" "MonitoringProfile"[] DEFAULT ARRAY[]::"MonitoringProfile"[];

-- AlterTable
ALTER TABLE "Task" DROP COLUMN "assigneeUserId";

-- CreateIndex
CREATE INDEX "DeadlineOccurrence_workspaceId_ownershipScope_filingRespons_idx" ON "DeadlineOccurrence"("workspaceId", "ownershipScope", "filingResponsibility");

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_workspaceId_id_key" ON "StoredFile"("workspaceId", "id");

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_workspaceId_closedProofFileId_fkey" FOREIGN KEY ("workspaceId", "closedProofFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

