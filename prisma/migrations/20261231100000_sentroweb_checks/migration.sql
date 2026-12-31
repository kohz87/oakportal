-- Checks in Sentroweb: two new tables and two new types only. No existing table or row changes.
-- CreateEnum
CREATE TYPE "ScreeningRunStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ScreeningCheckStatus" AS ENUM ('NOT_RUN', 'CLEAR', 'POSSIBLE_MATCH', 'ERROR');

-- CreateTable
CREATE TABLE "ScreeningRun" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT,
    "activeKey" TEXT,
    "requestedById" TEXT NOT NULL,
    "status" "ScreeningRunStatus" NOT NULL DEFAULT 'QUEUED',
    "fuzzy" BOOLEAN NOT NULL DEFAULT false,
    "creditsUsed" INTEGER NOT NULL DEFAULT 0,
    "errorCode" TEXT,
    "claimToken" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScreeningRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScreeningCheck" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "companyId" TEXT,
    "contactId" TEXT,
    "name" TEXT NOT NULL,
    "isEntity" BOOLEAN NOT NULL,
    "country" TEXT,
    "dateOfBirth" VARCHAR(10),
    "gender" VARCHAR(10),
    "status" "ScreeningCheckStatus" NOT NULL DEFAULT 'NOT_RUN',
    "matchCount" INTEGER NOT NULL DEFAULT 0,
    "matches" JSONB NOT NULL DEFAULT '[]',
    "submittedAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "documentId" TEXT,
    "screeningId" TEXT,
    "checkedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decision" "ContactScreeningDecision",
    "decisionNote" VARCHAR(1000),
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,

    CONSTRAINT "ScreeningCheck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScreeningRun_workspaceId_status_createdAt_idx" ON "ScreeningRun"("workspaceId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ScreeningRun_workspaceId_id_key" ON "ScreeningRun"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ScreeningRun_workspaceId_activeKey_key" ON "ScreeningRun"("workspaceId", "activeKey");

-- CreateIndex
CREATE INDEX "ScreeningCheck_workspaceId_runId_position_idx" ON "ScreeningCheck"("workspaceId", "runId", "position");

-- CreateIndex
CREATE INDEX "ScreeningCheck_workspaceId_companyId_createdAt_idx" ON "ScreeningCheck"("workspaceId", "companyId", "createdAt");

-- CreateIndex
CREATE INDEX "ScreeningCheck_workspaceId_contactId_createdAt_idx" ON "ScreeningCheck"("workspaceId", "contactId", "createdAt");

-- CreateIndex
CREATE INDEX "ScreeningCheck_workspaceId_screeningId_idx" ON "ScreeningCheck"("workspaceId", "screeningId");

-- AddForeignKey
ALTER TABLE "ScreeningRun" ADD CONSTRAINT "ScreeningRun_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScreeningCheck" ADD CONSTRAINT "ScreeningCheck_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScreeningCheck" ADD CONSTRAINT "ScreeningCheck_workspaceId_runId_fkey" FOREIGN KEY ("workspaceId", "runId") REFERENCES "ScreeningRun"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScreeningCheck" ADD CONSTRAINT "ScreeningCheck_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScreeningCheck" ADD CONSTRAINT "ScreeningCheck_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

