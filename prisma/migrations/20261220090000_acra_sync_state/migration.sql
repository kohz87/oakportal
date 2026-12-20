-- ACRA sync: the run stamp on mirror rows, and the lock, per-dataset counts and refusal state on the sync state row.
-- All columns are nullable or defaulted; both models are left out of workspace backups.

-- AlterTable
ALTER TABLE "AcraEntity" ADD COLUMN     "syncRunId" TEXT;

-- AlterTable
ALTER TABLE "AcraSyncState" ADD COLUMN     "lockRunId" TEXT,
ADD COLUMN     "lockHeartbeatAt" TIMESTAMP(3),
ADD COLUMN     "datasetCounts" JSONB,
ADD COLUMN     "smallerAccepted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "refusedDrops" JSONB,
ADD COLUMN     "refusedCounts" JSONB;
