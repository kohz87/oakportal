-- Keep one closing pair: completedAt / completedById. Carry over anything only the old pair held.
UPDATE "DeadlineOccurrence"
SET "completedAt" = COALESCE("completedAt", "closedAt"),
    "completedById" = COALESCE("completedById", "closedByUserId")
WHERE "closedAt" IS NOT NULL OR "closedByUserId" IS NOT NULL;

-- DropForeignKey
ALTER TABLE "DeadlineOccurrence" DROP CONSTRAINT "DeadlineOccurrence_closedByUserId_fkey";

-- AlterTable
ALTER TABLE "DeadlineOccurrence" DROP COLUMN "closedAt",
DROP COLUMN "closedByUserId";

-- Incorporation date is a calendar date. Stored instants are either Singapore midnight (16:00 UTC the day
-- before) or UTC midnight; adding 8 hours and taking the date gives the intended day for both.
ALTER TABLE "Company" ALTER COLUMN "incorporationDate" TYPE DATE
  USING (("incorporationDate" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Singapore')::date;

-- AlterTable
ALTER TABLE "ClientRequest" ADD COLUMN "publicTokenEncrypted" TEXT;
