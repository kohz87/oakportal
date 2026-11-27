-- AlterEnum
ALTER TYPE "TaskStageActionType" ADD VALUE 'FORM_REQUEST';
ALTER TYPE "TaskStageActionType" ADD VALUE 'DOCUMENT_REQUEST';
ALTER TYPE "TaskStageActionType" ADD VALUE 'APPROVAL';
ALTER TYPE "TaskStageActionType" ADD VALUE 'CREATE_SERVICE';
ALTER TYPE "TaskStageActionType" ADD VALUE 'WAIT_UNTIL';
ALTER TYPE "TaskStageActionType" ADD VALUE 'AGENT_STEP';

-- CreateEnum
CREATE TYPE "TaskStageDecision" AS ENUM ('APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "TaskStage" ADD COLUMN "linkedRecordId" TEXT,
ADD COLUMN "decision" "TaskStageDecision",
ADD COLUMN "decidedById" TEXT,
ADD COLUMN "decidedByName" VARCHAR(200),
ADD COLUMN "decidedAt" TIMESTAMP(3),
ADD COLUMN "decisionNote" VARCHAR(1000);

-- CreateIndex
CREATE INDEX "TaskStage_workspaceId_linkedRecordId_idx" ON "TaskStage"("workspaceId", "linkedRecordId");

-- CreateIndex
CREATE INDEX "TaskStage_workspaceId_actionType_status_idx" ON "TaskStage"("workspaceId", "actionType", "status");
