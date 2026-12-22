-- CreateEnum
CREATE TYPE "AutomationTrigger" AS ENUM ('FORM_SUBMITTED', 'ENVELOPE_COMPLETED', 'DOCUMENT_FINALISED', 'COMPANY_CREATED');

-- CreateEnum
CREATE TYPE "AutomationStatus" AS ENUM ('DRAFT', 'ENABLED', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AutomationActionType" AS ENUM ('AI_REVIEW', 'UPDATE_RECORDS_FROM_RESPONSE', 'PROPOSE_COMPANY_UPDATE', 'PREPARE_DOCUMENT', 'START_TASK', 'HAND_TO_SCORE');

-- CreateEnum
CREATE TYPE "AutomationEventStatus" AS ENUM ('PENDING', 'PROCESSING', 'DONE', 'SKIPPED');

-- CreateEnum
CREATE TYPE "AutomationRunStatus" AS ENUM ('RUNNING', 'SUCCEEDED', 'NEEDS_ATTENTION', 'DISMISSED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "AutomationStepStatus" AS ENUM ('PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED_RETRYABLE', 'NEEDS_ATTENTION', 'DISMISSED');

-- AlterEnum
ALTER TYPE "IntakeSourceKind" ADD VALUE 'AUTOMATION';

-- AlterEnum
ALTER TYPE "ProposalSource" ADD VALUE 'AUTOMATION';

-- CreateTable
CREATE TABLE "Automation" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" VARCHAR(2000),
    "trigger" "AutomationTrigger" NOT NULL,
    "formId" TEXT,
    "conditions" JSONB NOT NULL,
    "status" "AutomationStatus" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "ownerUserId" TEXT,
    "enabledAt" TIMESTAMP(3),
    "enabledById" TEXT,
    "pausedReason" VARCHAR(500),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Automation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutomationStep" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "automationId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "actionType" "AutomationActionType" NOT NULL,
    "config" JSONB NOT NULL,

    CONSTRAINT "AutomationStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutomationEvent" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "trigger" "AutomationTrigger" NOT NULL,
    "eventKey" VARCHAR(200) NOT NULL,
    "subjectId" VARCHAR(64) NOT NULL,
    "formId" TEXT,
    "originRunId" TEXT,
    "actorType" "ActorType" NOT NULL,
    "actorName" VARCHAR(200) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "AutomationEventStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimToken" VARCHAR(36),
    "leaseExpiresAt" TIMESTAMP(3),
    "lastError" VARCHAR(2000),
    "matchedAt" TIMESTAMP(3),

    CONSTRAINT "AutomationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutomationRun" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "automationId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "automationRevision" INTEGER NOT NULL,
    "definition" JSONB NOT NULL,
    "facts" JSONB NOT NULL,
    "status" "AutomationRunStatus" NOT NULL DEFAULT 'RUNNING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "AutomationRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutomationStepRun" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "actionType" "AutomationActionType" NOT NULL,
    "effectKey" VARCHAR(64) NOT NULL,
    "status" "AutomationStepStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimToken" VARCHAR(36),
    "leaseExpiresAt" TIMESTAMP(3),
    "outputKind" VARCHAR(40),
    "outputRef" VARCHAR(64),
    "lastErrorCode" VARCHAR(100),
    "lastError" VARCHAR(2000),
    "needsInput" VARCHAR(40),
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" VARCHAR(2000),
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "AutomationStepRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Automation_workspaceId_trigger_status_idx" ON "Automation"("workspaceId", "trigger", "status");

-- CreateIndex
CREATE INDEX "Automation_workspaceId_formId_idx" ON "Automation"("workspaceId", "formId");

-- CreateIndex
CREATE UNIQUE INDEX "Automation_workspaceId_id_key" ON "Automation"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Automation_workspaceId_name_key" ON "Automation"("workspaceId", "name");

-- CreateIndex
CREATE INDEX "AutomationStep_workspaceId_idx" ON "AutomationStep"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationStep_automationId_position_key" ON "AutomationStep"("automationId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationStep_workspaceId_id_key" ON "AutomationStep"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "AutomationEvent_workspaceId_status_availableAt_idx" ON "AutomationEvent"("workspaceId", "status", "availableAt");

-- CreateIndex
CREATE INDEX "AutomationEvent_status_availableAt_idx" ON "AutomationEvent"("status", "availableAt");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationEvent_workspaceId_eventKey_key" ON "AutomationEvent"("workspaceId", "eventKey");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationEvent_workspaceId_id_key" ON "AutomationEvent"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "AutomationRun_workspaceId_automationId_createdAt_idx" ON "AutomationRun"("workspaceId", "automationId", "createdAt");

-- CreateIndex
CREATE INDEX "AutomationRun_workspaceId_status_idx" ON "AutomationRun"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationRun_eventId_automationId_key" ON "AutomationRun"("eventId", "automationId");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationRun_workspaceId_id_key" ON "AutomationRun"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "AutomationStepRun_workspaceId_status_availableAt_idx" ON "AutomationStepRun"("workspaceId", "status", "availableAt");

-- CreateIndex
CREATE INDEX "AutomationStepRun_workspaceId_outputKind_outputRef_idx" ON "AutomationStepRun"("workspaceId", "outputKind", "outputRef");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationStepRun_runId_position_key" ON "AutomationStepRun"("runId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationStepRun_workspaceId_effectKey_key" ON "AutomationStepRun"("workspaceId", "effectKey");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationStepRun_workspaceId_id_key" ON "AutomationStepRun"("workspaceId", "id");

-- AddForeignKey
ALTER TABLE "Automation" ADD CONSTRAINT "Automation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Automation" ADD CONSTRAINT "Automation_workspaceId_formId_fkey" FOREIGN KEY ("workspaceId", "formId") REFERENCES "Form"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Automation" ADD CONSTRAINT "Automation_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Automation" ADD CONSTRAINT "Automation_enabledById_fkey" FOREIGN KEY ("enabledById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Automation" ADD CONSTRAINT "Automation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationStep" ADD CONSTRAINT "AutomationStep_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationStep" ADD CONSTRAINT "AutomationStep_workspaceId_automationId_fkey" FOREIGN KEY ("workspaceId", "automationId") REFERENCES "Automation"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationEvent" ADD CONSTRAINT "AutomationEvent_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationRun" ADD CONSTRAINT "AutomationRun_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationRun" ADD CONSTRAINT "AutomationRun_workspaceId_automationId_fkey" FOREIGN KEY ("workspaceId", "automationId") REFERENCES "Automation"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationRun" ADD CONSTRAINT "AutomationRun_workspaceId_eventId_fkey" FOREIGN KEY ("workspaceId", "eventId") REFERENCES "AutomationEvent"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationStepRun" ADD CONSTRAINT "AutomationStepRun_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationStepRun" ADD CONSTRAINT "AutomationStepRun_workspaceId_runId_fkey" FOREIGN KEY ("workspaceId", "runId") REFERENCES "AutomationRun"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
