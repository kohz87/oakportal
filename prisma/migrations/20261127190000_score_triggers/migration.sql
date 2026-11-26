-- CreateEnum
CREATE TYPE "ScoreTriggerKind" AS ENUM ('ASK_SCORE', 'HAND_COMPANY', 'OVERDUE_DEADLINES', 'DECLINED_ENVELOPE', 'INTAKE_ITEM', 'PIPELINE_STEP');

-- CreateEnum
CREATE TYPE "ScoreJobLinkStatus" AS ENUM ('SENT', 'QUEUED');

-- CreateTable
CREATE TABLE "ScoreTrigger" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "kind" "ScoreTriggerKind" NOT NULL,
    "triggerUrl" TEXT NOT NULL,
    "secretEncrypted" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "lastCalledAt" TIMESTAMP(3),
    "lastStatus" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScoreTrigger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoreJobLink" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "kind" "ScoreTriggerKind" NOT NULL,
    "resource" TEXT NOT NULL,
    "resourceId" TEXT,
    "jobId" TEXT,
    "queueId" TEXT,
    "status" "ScoreJobLinkStatus" NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "question" TEXT,
    "pageContext" JSONB,

    CONSTRAINT "ScoreJobLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScoreTrigger_workspaceId_idx" ON "ScoreTrigger"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "ScoreTrigger_workspaceId_kind_key" ON "ScoreTrigger"("workspaceId", "kind");

-- CreateIndex
CREATE INDEX "ScoreJobLink_workspaceId_resource_resourceId_idx" ON "ScoreJobLink"("workspaceId", "resource", "resourceId");

-- CreateIndex
CREATE INDEX "ScoreJobLink_workspaceId_createdAt_idx" ON "ScoreJobLink"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "ScoreJobLink_createdById_idx" ON "ScoreJobLink"("createdById");

-- AddForeignKey
ALTER TABLE "ScoreTrigger" ADD CONSTRAINT "ScoreTrigger_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreJobLink" ADD CONSTRAINT "ScoreJobLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreJobLink" ADD CONSTRAINT "ScoreJobLink_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
