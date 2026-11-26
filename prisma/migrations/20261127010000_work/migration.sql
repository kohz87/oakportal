-- CreateEnum
CREATE TYPE "ClientServiceSource" AS ENUM ('AGREEMENT', 'MANUAL');

-- CreateEnum
CREATE TYPE "ClientServiceStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "ServiceCadence" AS ENUM ('MONTHLY', 'QUARTERLY', 'SEMI_ANNUALLY', 'ANNUALLY', 'ONE_TIME', 'AD_HOC', 'CUSTOM');

-- CreateEnum
CREATE TYPE "DeadlineRuleVersionState" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "DeadlineParameterType" AS ENUM ('DATE', 'INTEGER', 'DECIMAL', 'STRING', 'BOOLEAN', 'ENUM');

-- CreateEnum
CREATE TYPE "DeadlineMilestoneGenerationMode" AS ENUM ('ONCE_PER_CYCLE', 'ONCE_PER_SCHEDULE_ENTRY');

-- CreateEnum
CREATE TYPE "BusinessDayAdjustment" AS ENUM ('NONE', 'PREVIOUS', 'NEXT');

-- CreateEnum
CREATE TYPE "ServiceCycleOrigin" AS ENUM ('RULE', 'MANUAL_TRIGGER');

-- CreateEnum
CREATE TYPE "DeadlineType" AS ENUM ('STATUTORY', 'CLIENT', 'INTERNAL');

-- CreateEnum
CREATE TYPE "DeadlineOccurrenceStatus" AS ENUM ('OPEN', 'COMPLETED', 'WAIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DeadlineOwnershipScope" AS ENUM ('SERVICE', 'COMPANY');

-- CreateEnum
CREATE TYPE "FinancialPeriodProvenance" AS ENUM ('CONFIRMED', 'IMPORTED');

-- CreateEnum
CREATE TYPE "BusinessHolidaySourceType" AS ENUM ('MANUAL', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TaskStageStatus" AS ENUM ('NOT_STARTED', 'WAITING', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'FAILED');

-- CreateEnum
CREATE TYPE "TaskStageActionType" AS ENUM ('MANUAL', 'COMPANY_PROFILE', 'DOCUMENT_GENERATION', 'ESIGNING');

-- CreateEnum
CREATE TYPE "TaskStageOutcomeType" AS ENUM ('COMPANY', 'GENERATED_DOCUMENT', 'ESIGNING_ENVELOPE');

-- CreateEnum
CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateTable
CREATE TABLE "BusinessCalendar" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "jurisdictionCode" VARCHAR(10) NOT NULL,
    "timeZone" VARCHAR(100) NOT NULL,
    "weekendDays" INTEGER[] DEFAULT ARRAY[0, 6]::INTEGER[],
    "revision" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessCalendar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessHoliday" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "calendarId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sourceType" "BusinessHolidaySourceType" NOT NULL DEFAULT 'MANUAL',
    "sourceProvider" TEXT,
    "sourceDatasetId" VARCHAR(100),
    "sourceRecordKey" VARCHAR(100),
    "sourceDataAsOf" VARCHAR(64),
    "sourceImportedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessHoliday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceFamily" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "displayColor" VARCHAR(7) NOT NULL DEFAULT '#2F6F5E',
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ServiceFamily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceVariant" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "sowPartialId" TEXT,
    "code" VARCHAR(100) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "serviceCadence" "ServiceCadence" NOT NULL,
    "customCadenceLabel" VARCHAR(100),
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "monitoringProfiles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ServiceVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeadlineRule" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "archivedAt" TIMESTAMP(3),
    "archivedById" TEXT,
    "archiveReason" TEXT,
    "currentVersionId" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeadlineRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeadlineRuleVersion" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "state" "DeadlineRuleVersionState" NOT NULL,
    "schemaVersion" INTEGER NOT NULL,
    "recurrence" JSONB NOT NULL DEFAULT '{}',
    "applicability" JSONB NOT NULL DEFAULT '{}',
    "configHash" VARCHAR(64) NOT NULL,
    "draftRevision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMP(3),
    "publishedById" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeadlineRuleVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeadlineRuleParameterDefinition" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "ruleVersionId" TEXT NOT NULL,
    "key" VARCHAR(100) NOT NULL,
    "label" VARCHAR(200) NOT NULL,
    "type" "DeadlineParameterType" NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "defaultValue" JSONB,
    "validation" JSONB,
    "helpText" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeadlineRuleParameterDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeadlineMilestoneTemplate" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "ruleVersionId" TEXT NOT NULL,
    "milestoneKey" VARCHAR(100) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "type" "DeadlineType" NOT NULL,
    "generationMode" "DeadlineMilestoneGenerationMode" NOT NULL,
    "dateExpression" JSONB NOT NULL,
    "businessDayAdjustment" "BusinessDayAdjustment" NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeadlineMilestoneTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceVariantDeadlineRule" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "serviceVariantId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "enabledByDefault" BOOLEAN NOT NULL DEFAULT true,
    "parameterDefaults" JSONB NOT NULL DEFAULT '{}',
    "scheduleDefaults" JSONB NOT NULL DEFAULT '[]',
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceVariantDeadlineRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientServiceDeadlineRule" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "clientServiceId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "parameterValues" JSONB NOT NULL DEFAULT '{}',
    "parameterProvenance" JSONB NOT NULL DEFAULT '{}',
    "scheduleEntries" JSONB NOT NULL DEFAULT '[]',
    "lastEvaluatedVersionId" TEXT,
    "applicabilityState" TEXT NOT NULL DEFAULT 'MISSING_INPUT',
    "applicabilityReason" TEXT,
    "configHash" VARCHAR(64),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "ClientServiceDeadlineRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientService" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "source" "ClientServiceSource" NOT NULL DEFAULT 'AGREEMENT',
    "agreementId" TEXT,
    "agreementItemId" TEXT,
    "serviceVariantId" TEXT NOT NULL,
    "familyName" VARCHAR(200) NOT NULL,
    "serviceName" VARCHAR(200) NOT NULL,
    "status" "ClientServiceStatus" NOT NULL DEFAULT 'ACTIVE',
    "serviceCadence" "ServiceCadence" NOT NULL,
    "customCadenceLabel" VARCHAR(100),
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "fieldValues" JSONB NOT NULL DEFAULT '{}',
    "engagementStartYearOfAssessment" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedReason" TEXT,

    CONSTRAINT "ClientService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceCycle" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "ownershipScope" "DeadlineOwnershipScope" NOT NULL DEFAULT 'SERVICE',
    "clientServiceId" TEXT,
    "obligationCode" VARCHAR(100),
    "obligationPeriodKey" VARCHAR(40),
    "ruleId" TEXT NOT NULL,
    "ruleVersionId" TEXT NOT NULL,
    "businessCalendarId" TEXT,
    "businessCalendarRevision" INTEGER,
    "periodKey" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "generationKey" TEXT NOT NULL,
    "origin" "ServiceCycleOrigin" NOT NULL,
    "recurrenceAnchor" JSONB NOT NULL DEFAULT '{}',
    "sourceSnapshot" JSONB NOT NULL DEFAULT '{}',
    "evaluationHash" VARCHAR(64) NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceCycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeadlineOccurrence" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "ownershipScope" "DeadlineOwnershipScope" NOT NULL DEFAULT 'SERVICE',
    "clientServiceId" TEXT,
    "obligationCode" VARCHAR(100),
    "obligationPeriodKey" VARCHAR(40),
    "financialPeriodStart" DATE,
    "financialPeriodEnd" DATE,
    "yearOfAssessment" INTEGER,
    "periodProvisional" BOOLEAN NOT NULL DEFAULT false,
    "filingResponsibility" TEXT,
    "responsibilitySource" TEXT,
    "deliveryClientServiceId" TEXT,
    "filingProviderName" VARCHAR(200),
    "responsibilityConfirmedAt" TIMESTAMP(3),
    "responsibilityConfirmedById" TEXT,
    "monitoringOwnerId" TEXT,
    "coverageTiming" VARCHAR(20),
    "filingStatusUnconfirmed" BOOLEAN NOT NULL DEFAULT false,
    "cycleId" TEXT NOT NULL,
    "ruleVersionId" TEXT NOT NULL,
    "milestoneKey" TEXT NOT NULL,
    "scheduleEntryKey" TEXT NOT NULL DEFAULT '',
    "deadlineType" "DeadlineType" NOT NULL,
    "calculatedDueDate" DATE NOT NULL,
    "operativeDueDate" DATE NOT NULL,
    "dateOverridden" BOOLEAN NOT NULL DEFAULT false,
    "dateOverride" DATE,
    "dateOverrideReason" TEXT,
    "dateOverriddenById" TEXT,
    "dateOverriddenAt" TIMESTAMP(3),
    "status" "DeadlineOccurrenceStatus" NOT NULL DEFAULT 'OPEN',
    "completedAt" TIMESTAMP(3),
    "completedById" TEXT,
    "waivedAt" TIMESTAMP(3),
    "waivedById" TEXT,
    "waiverReason" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledById" TEXT,
    "cancellationReason" TEXT,
    "notes" TEXT,
    "origin" "ServiceCycleOrigin" NOT NULL DEFAULT 'RULE',
    "closedAt" TIMESTAMP(3),
    "closedByUserId" TEXT,
    "closedProofNote" TEXT,
    "closedProofFileId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeadlineOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyFinancialPeriod" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "yearsOfAssessment" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "provenance" "FinancialPeriodProvenance" NOT NULL DEFAULT 'CONFIRMED',
    "confirmedAt" TIMESTAMP(3),
    "confirmedById" TEXT,
    "notes" VARCHAR(1000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyFinancialPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskPipeline" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedReason" TEXT,

    CONSTRAINT "TaskPipeline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskPipelineVersion" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "pipelineId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskPipelineVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskPipelineStage" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL,
    "actionType" "TaskStageActionType" NOT NULL,
    "icon" VARCHAR(100) NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "actionConfig" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskPipelineStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "pipelineVersionId" TEXT NOT NULL,
    "companyId" TEXT,
    "ownerId" TEXT,
    "assigneeUserId" TEXT,
    "title" VARCHAR(300) NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "dueDate" DATE,
    "snapshotLockedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedReason" TEXT,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskStage" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL,
    "actionType" "TaskStageActionType" NOT NULL,
    "icon" VARCHAR(100) NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "actionConfig" JSONB,
    "status" "TaskStageStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "assigneeId" TEXT,
    "notes" TEXT,
    "skipReason" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskStageChecklistItem" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "taskStageId" TEXT NOT NULL,
    "label" VARCHAR(300) NOT NULL,
    "position" INTEGER NOT NULL,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskStageChecklistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskStageOutcome" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "taskStageId" TEXT NOT NULL,
    "type" "TaskStageOutcomeType" NOT NULL,
    "companyId" TEXT,
    "generatedDocumentId" TEXT,
    "esigningEnvelopeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskStageOutcome_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BusinessCalendar_workspaceId_idx" ON "BusinessCalendar"("workspaceId");

-- CreateIndex
CREATE INDEX "BusinessCalendar_workspaceId_isActive_idx" ON "BusinessCalendar"("workspaceId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessCalendar_workspaceId_name_key" ON "BusinessCalendar"("workspaceId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessCalendar_workspaceId_id_key" ON "BusinessCalendar"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "BusinessHoliday_workspaceId_idx" ON "BusinessHoliday"("workspaceId");

-- CreateIndex
CREATE INDEX "BusinessHoliday_workspaceId_calendarId_date_idx" ON "BusinessHoliday"("workspaceId", "calendarId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessHoliday_calendarId_date_key" ON "BusinessHoliday"("calendarId", "date");

-- CreateIndex
CREATE INDEX "ServiceFamily_workspaceId_idx" ON "ServiceFamily"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceFamily_workspaceId_deletedAt_isActive_idx" ON "ServiceFamily"("workspaceId", "deletedAt", "isActive");

-- CreateIndex
CREATE INDEX "ServiceFamily_workspaceId_displayOrder_idx" ON "ServiceFamily"("workspaceId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceFamily_workspaceId_code_key" ON "ServiceFamily"("workspaceId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceFamily_workspaceId_id_key" ON "ServiceFamily"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ServiceVariant_workspaceId_idx" ON "ServiceVariant"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceVariant_workspaceId_familyId_deletedAt_isActive_idx" ON "ServiceVariant"("workspaceId", "familyId", "deletedAt", "isActive");

-- CreateIndex
CREATE INDEX "ServiceVariant_workspaceId_displayOrder_idx" ON "ServiceVariant"("workspaceId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceVariant_workspaceId_code_key" ON "ServiceVariant"("workspaceId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceVariant_workspaceId_id_key" ON "ServiceVariant"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineRule_currentVersionId_key" ON "DeadlineRule"("currentVersionId");

-- CreateIndex
CREATE INDEX "DeadlineRule_workspaceId_idx" ON "DeadlineRule"("workspaceId");

-- CreateIndex
CREATE INDEX "DeadlineRule_workspaceId_isActive_idx" ON "DeadlineRule"("workspaceId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineRule_workspaceId_code_key" ON "DeadlineRule"("workspaceId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineRule_workspaceId_currentVersionId_key" ON "DeadlineRule"("workspaceId", "currentVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineRule_workspaceId_id_key" ON "DeadlineRule"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DeadlineRuleVersion_workspaceId_idx" ON "DeadlineRuleVersion"("workspaceId");

-- CreateIndex
CREATE INDEX "DeadlineRuleVersion_workspaceId_state_idx" ON "DeadlineRuleVersion"("workspaceId", "state");

-- CreateIndex
CREATE INDEX "DeadlineRuleVersion_ruleId_state_idx" ON "DeadlineRuleVersion"("ruleId", "state");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineRuleVersion_ruleId_version_key" ON "DeadlineRuleVersion"("ruleId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineRuleVersion_workspaceId_id_key" ON "DeadlineRuleVersion"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DeadlineRuleParameterDefinition_workspaceId_idx" ON "DeadlineRuleParameterDefinition"("workspaceId");

-- CreateIndex
CREATE INDEX "DeadlineRuleParameterDefinition_workspaceId_ruleVersionId_d_idx" ON "DeadlineRuleParameterDefinition"("workspaceId", "ruleVersionId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineRuleParameterDefinition_ruleVersionId_key_key" ON "DeadlineRuleParameterDefinition"("ruleVersionId", "key");

-- CreateIndex
CREATE INDEX "DeadlineMilestoneTemplate_workspaceId_idx" ON "DeadlineMilestoneTemplate"("workspaceId");

-- CreateIndex
CREATE INDEX "DeadlineMilestoneTemplate_workspaceId_ruleVersionId_display_idx" ON "DeadlineMilestoneTemplate"("workspaceId", "ruleVersionId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineMilestoneTemplate_ruleVersionId_milestoneKey_key" ON "DeadlineMilestoneTemplate"("ruleVersionId", "milestoneKey");

-- CreateIndex
CREATE INDEX "ServiceVariantDeadlineRule_workspaceId_idx" ON "ServiceVariantDeadlineRule"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceVariantDeadlineRule_workspaceId_serviceVariantId_dis_idx" ON "ServiceVariantDeadlineRule"("workspaceId", "serviceVariantId", "displayOrder");

-- CreateIndex
CREATE INDEX "ServiceVariantDeadlineRule_workspaceId_ruleId_idx" ON "ServiceVariantDeadlineRule"("workspaceId", "ruleId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceVariantDeadlineRule_serviceVariantId_ruleId_key" ON "ServiceVariantDeadlineRule"("serviceVariantId", "ruleId");

-- CreateIndex
CREATE INDEX "ClientServiceDeadlineRule_workspaceId_idx" ON "ClientServiceDeadlineRule"("workspaceId");

-- CreateIndex
CREATE INDEX "ClientServiceDeadlineRule_workspaceId_clientServiceId_enabl_idx" ON "ClientServiceDeadlineRule"("workspaceId", "clientServiceId", "enabled");

-- CreateIndex
CREATE INDEX "ClientServiceDeadlineRule_workspaceId_ruleId_idx" ON "ClientServiceDeadlineRule"("workspaceId", "ruleId");

-- CreateIndex
CREATE UNIQUE INDEX "ClientServiceDeadlineRule_clientServiceId_ruleId_key" ON "ClientServiceDeadlineRule"("clientServiceId", "ruleId");

-- CreateIndex
CREATE INDEX "ClientService_workspaceId_idx" ON "ClientService"("workspaceId");

-- CreateIndex
CREATE INDEX "ClientService_workspaceId_companyId_status_deletedAt_idx" ON "ClientService"("workspaceId", "companyId", "status", "deletedAt");

-- CreateIndex
CREATE INDEX "ClientService_workspaceId_agreementId_idx" ON "ClientService"("workspaceId", "agreementId");

-- CreateIndex
CREATE INDEX "ClientService_workspaceId_serviceVariantId_idx" ON "ClientService"("workspaceId", "serviceVariantId");

-- CreateIndex
CREATE INDEX "ClientService_workspaceId_companyId_serviceVariantId_startD_idx" ON "ClientService"("workspaceId", "companyId", "serviceVariantId", "startDate", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ClientService_agreementItemId_companyId_key" ON "ClientService"("agreementItemId", "companyId");

-- CreateIndex
CREATE UNIQUE INDEX "ClientService_workspaceId_id_key" ON "ClientService"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ServiceCycle_workspaceId_idx" ON "ServiceCycle"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceCycle_workspaceId_companyId_periodStart_periodEnd_idx" ON "ServiceCycle"("workspaceId", "companyId", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "ServiceCycle_workspaceId_clientServiceId_periodStart_idx" ON "ServiceCycle"("workspaceId", "clientServiceId", "periodStart");

-- CreateIndex
CREATE INDEX "ServiceCycle_workspaceId_ruleId_periodKey_idx" ON "ServiceCycle"("workspaceId", "ruleId", "periodKey");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceCycle_workspaceId_clientServiceId_ruleId_periodKey_g_key" ON "ServiceCycle"("workspaceId", "clientServiceId", "ruleId", "periodKey", "generationKey", "origin");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceCycle_workspaceId_id_key" ON "ServiceCycle"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DeadlineOccurrence_workspaceId_idx" ON "DeadlineOccurrence"("workspaceId");

-- CreateIndex
CREATE INDEX "DeadlineOccurrence_workspaceId_operativeDueDate_status_idx" ON "DeadlineOccurrence"("workspaceId", "operativeDueDate", "status");

-- CreateIndex
CREATE INDEX "DeadlineOccurrence_workspaceId_companyId_operativeDueDate_s_idx" ON "DeadlineOccurrence"("workspaceId", "companyId", "operativeDueDate", "status");

-- CreateIndex
CREATE INDEX "DeadlineOccurrence_workspaceId_clientServiceId_operativeDue_idx" ON "DeadlineOccurrence"("workspaceId", "clientServiceId", "operativeDueDate");

-- CreateIndex
CREATE INDEX "DeadlineOccurrence_workspaceId_ownershipScope_filingRespons_idx" ON "DeadlineOccurrence"("workspaceId", "ownershipScope", "filingResponsibility");

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineOccurrence_workspaceId_cycleId_milestoneKey_schedul_key" ON "DeadlineOccurrence"("workspaceId", "cycleId", "milestoneKey", "scheduleEntryKey");

-- CreateIndex
CREATE INDEX "CompanyFinancialPeriod_workspaceId_idx" ON "CompanyFinancialPeriod"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyFinancialPeriod_workspaceId_companyId_periodStart_idx" ON "CompanyFinancialPeriod"("workspaceId", "companyId", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyFinancialPeriod_workspaceId_companyId_periodEnd_key" ON "CompanyFinancialPeriod"("workspaceId", "companyId", "periodEnd");

-- CreateIndex
CREATE INDEX "TaskPipeline_workspaceId_idx" ON "TaskPipeline"("workspaceId");

-- CreateIndex
CREATE INDEX "TaskPipeline_workspaceId_deletedAt_idx" ON "TaskPipeline"("workspaceId", "deletedAt");

-- CreateIndex
CREATE INDEX "TaskPipeline_workspaceId_name_idx" ON "TaskPipeline"("workspaceId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "TaskPipeline_workspaceId_id_key" ON "TaskPipeline"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "TaskPipelineVersion_workspaceId_idx" ON "TaskPipelineVersion"("workspaceId");

-- CreateIndex
CREATE INDEX "TaskPipelineVersion_workspaceId_pipelineId_version_idx" ON "TaskPipelineVersion"("workspaceId", "pipelineId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "TaskPipelineVersion_pipelineId_version_key" ON "TaskPipelineVersion"("pipelineId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "TaskPipelineVersion_workspaceId_id_key" ON "TaskPipelineVersion"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "TaskPipelineStage_workspaceId_idx" ON "TaskPipelineStage"("workspaceId");

-- CreateIndex
CREATE INDEX "TaskPipelineStage_workspaceId_versionId_position_idx" ON "TaskPipelineStage"("workspaceId", "versionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "TaskPipelineStage_versionId_position_key" ON "TaskPipelineStage"("versionId", "position");

-- CreateIndex
CREATE INDEX "Task_workspaceId_idx" ON "Task"("workspaceId");

-- CreateIndex
CREATE INDEX "Task_workspaceId_status_deletedAt_idx" ON "Task"("workspaceId", "status", "deletedAt");

-- CreateIndex
CREATE INDEX "Task_workspaceId_pipelineVersionId_idx" ON "Task"("workspaceId", "pipelineVersionId");

-- CreateIndex
CREATE INDEX "Task_workspaceId_companyId_idx" ON "Task"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "Task_workspaceId_ownerId_idx" ON "Task"("workspaceId", "ownerId");

-- CreateIndex
CREATE INDEX "Task_workspaceId_assigneeUserId_idx" ON "Task"("workspaceId", "assigneeUserId");

-- CreateIndex
CREATE INDEX "Task_workspaceId_dueDate_idx" ON "Task"("workspaceId", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "Task_workspaceId_id_key" ON "Task"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "TaskStage_workspaceId_idx" ON "TaskStage"("workspaceId");

-- CreateIndex
CREATE INDEX "TaskStage_workspaceId_taskId_status_idx" ON "TaskStage"("workspaceId", "taskId", "status");

-- CreateIndex
CREATE INDEX "TaskStage_workspaceId_assigneeId_idx" ON "TaskStage"("workspaceId", "assigneeId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskStage_taskId_position_key" ON "TaskStage"("taskId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "TaskStage_workspaceId_id_key" ON "TaskStage"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "TaskStageChecklistItem_workspaceId_idx" ON "TaskStageChecklistItem"("workspaceId");

-- CreateIndex
CREATE INDEX "TaskStageChecklistItem_workspaceId_taskStageId_position_idx" ON "TaskStageChecklistItem"("workspaceId", "taskStageId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "TaskStageChecklistItem_taskStageId_position_key" ON "TaskStageChecklistItem"("taskStageId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "TaskStageOutcome_taskStageId_key" ON "TaskStageOutcome"("taskStageId");

-- CreateIndex
CREATE INDEX "TaskStageOutcome_workspaceId_idx" ON "TaskStageOutcome"("workspaceId");

-- CreateIndex
CREATE INDEX "TaskStageOutcome_workspaceId_type_idx" ON "TaskStageOutcome"("workspaceId", "type");

-- CreateIndex
CREATE INDEX "TaskStageOutcome_workspaceId_companyId_idx" ON "TaskStageOutcome"("workspaceId", "companyId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskStageOutcome_workspaceId_taskStageId_key" ON "TaskStageOutcome"("workspaceId", "taskStageId");

-- AddForeignKey
ALTER TABLE "BusinessCalendar" ADD CONSTRAINT "BusinessCalendar_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessHoliday" ADD CONSTRAINT "BusinessHoliday_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessHoliday" ADD CONSTRAINT "BusinessHoliday_workspaceId_calendarId_fkey" FOREIGN KEY ("workspaceId", "calendarId") REFERENCES "BusinessCalendar"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceFamily" ADD CONSTRAINT "ServiceFamily_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariant" ADD CONSTRAINT "ServiceVariant_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariant" ADD CONSTRAINT "ServiceVariant_workspaceId_familyId_fkey" FOREIGN KEY ("workspaceId", "familyId") REFERENCES "ServiceFamily"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRule" ADD CONSTRAINT "DeadlineRule_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRule" ADD CONSTRAINT "DeadlineRule_workspaceId_currentVersionId_fkey" FOREIGN KEY ("workspaceId", "currentVersionId") REFERENCES "DeadlineRuleVersion"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRule" ADD CONSTRAINT "DeadlineRule_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRule" ADD CONSTRAINT "DeadlineRule_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRule" ADD CONSTRAINT "DeadlineRule_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRuleVersion" ADD CONSTRAINT "DeadlineRuleVersion_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRuleVersion" ADD CONSTRAINT "DeadlineRuleVersion_workspaceId_ruleId_fkey" FOREIGN KEY ("workspaceId", "ruleId") REFERENCES "DeadlineRule"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRuleVersion" ADD CONSTRAINT "DeadlineRuleVersion_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRuleVersion" ADD CONSTRAINT "DeadlineRuleVersion_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRuleParameterDefinition" ADD CONSTRAINT "DeadlineRuleParameterDefinition_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineRuleParameterDefinition" ADD CONSTRAINT "DeadlineRuleParameterDefinition_workspaceId_ruleVersionId_fkey" FOREIGN KEY ("workspaceId", "ruleVersionId") REFERENCES "DeadlineRuleVersion"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineMilestoneTemplate" ADD CONSTRAINT "DeadlineMilestoneTemplate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineMilestoneTemplate" ADD CONSTRAINT "DeadlineMilestoneTemplate_workspaceId_ruleVersionId_fkey" FOREIGN KEY ("workspaceId", "ruleVersionId") REFERENCES "DeadlineRuleVersion"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariantDeadlineRule" ADD CONSTRAINT "ServiceVariantDeadlineRule_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariantDeadlineRule" ADD CONSTRAINT "ServiceVariantDeadlineRule_workspaceId_serviceVariantId_fkey" FOREIGN KEY ("workspaceId", "serviceVariantId") REFERENCES "ServiceVariant"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariantDeadlineRule" ADD CONSTRAINT "ServiceVariantDeadlineRule_workspaceId_ruleId_fkey" FOREIGN KEY ("workspaceId", "ruleId") REFERENCES "DeadlineRule"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceDeadlineRule" ADD CONSTRAINT "ClientServiceDeadlineRule_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceDeadlineRule" ADD CONSTRAINT "ClientServiceDeadlineRule_workspaceId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId") REFERENCES "ClientService"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceDeadlineRule" ADD CONSTRAINT "ClientServiceDeadlineRule_workspaceId_ruleId_fkey" FOREIGN KEY ("workspaceId", "ruleId") REFERENCES "DeadlineRule"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceDeadlineRule" ADD CONSTRAINT "ClientServiceDeadlineRule_workspaceId_lastEvaluatedVersion_fkey" FOREIGN KEY ("workspaceId", "lastEvaluatedVersionId") REFERENCES "DeadlineRuleVersion"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceDeadlineRule" ADD CONSTRAINT "ClientServiceDeadlineRule_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientService" ADD CONSTRAINT "ClientService_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientService" ADD CONSTRAINT "ClientService_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientService" ADD CONSTRAINT "ClientService_workspaceId_serviceVariantId_fkey" FOREIGN KEY ("workspaceId", "serviceVariantId") REFERENCES "ServiceVariant"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCycle" ADD CONSTRAINT "ServiceCycle_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCycle" ADD CONSTRAINT "ServiceCycle_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCycle" ADD CONSTRAINT "ServiceCycle_workspaceId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId") REFERENCES "ClientService"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCycle" ADD CONSTRAINT "ServiceCycle_workspaceId_ruleId_fkey" FOREIGN KEY ("workspaceId", "ruleId") REFERENCES "DeadlineRule"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCycle" ADD CONSTRAINT "ServiceCycle_workspaceId_ruleVersionId_fkey" FOREIGN KEY ("workspaceId", "ruleVersionId") REFERENCES "DeadlineRuleVersion"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCycle" ADD CONSTRAINT "ServiceCycle_workspaceId_businessCalendarId_fkey" FOREIGN KEY ("workspaceId", "businessCalendarId") REFERENCES "BusinessCalendar"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCycle" ADD CONSTRAINT "ServiceCycle_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_workspaceId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId") REFERENCES "ClientService"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_workspaceId_deliveryClientServiceId_fkey" FOREIGN KEY ("workspaceId", "deliveryClientServiceId") REFERENCES "ClientService"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_workspaceId_cycleId_fkey" FOREIGN KEY ("workspaceId", "cycleId") REFERENCES "ServiceCycle"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_workspaceId_ruleVersionId_fkey" FOREIGN KEY ("workspaceId", "ruleVersionId") REFERENCES "DeadlineRuleVersion"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_dateOverriddenById_fkey" FOREIGN KEY ("dateOverriddenById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_completedById_fkey" FOREIGN KEY ("completedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_waivedById_fkey" FOREIGN KEY ("waivedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeadlineOccurrence" ADD CONSTRAINT "DeadlineOccurrence_closedByUserId_fkey" FOREIGN KEY ("closedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyFinancialPeriod" ADD CONSTRAINT "CompanyFinancialPeriod_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyFinancialPeriod" ADD CONSTRAINT "CompanyFinancialPeriod_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskPipeline" ADD CONSTRAINT "TaskPipeline_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskPipelineVersion" ADD CONSTRAINT "TaskPipelineVersion_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskPipelineVersion" ADD CONSTRAINT "TaskPipelineVersion_workspaceId_pipelineId_fkey" FOREIGN KEY ("workspaceId", "pipelineId") REFERENCES "TaskPipeline"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskPipelineStage" ADD CONSTRAINT "TaskPipelineStage_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskPipelineStage" ADD CONSTRAINT "TaskPipelineStage_workspaceId_versionId_fkey" FOREIGN KEY ("workspaceId", "versionId") REFERENCES "TaskPipelineVersion"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_workspaceId_pipelineVersionId_fkey" FOREIGN KEY ("workspaceId", "pipelineVersionId") REFERENCES "TaskPipelineVersion"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_assigneeUserId_fkey" FOREIGN KEY ("assigneeUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStage" ADD CONSTRAINT "TaskStage_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStage" ADD CONSTRAINT "TaskStage_workspaceId_taskId_fkey" FOREIGN KEY ("workspaceId", "taskId") REFERENCES "Task"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStage" ADD CONSTRAINT "TaskStage_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStageChecklistItem" ADD CONSTRAINT "TaskStageChecklistItem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStageChecklistItem" ADD CONSTRAINT "TaskStageChecklistItem_workspaceId_taskStageId_fkey" FOREIGN KEY ("workspaceId", "taskStageId") REFERENCES "TaskStage"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStageOutcome" ADD CONSTRAINT "TaskStageOutcome_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStageOutcome" ADD CONSTRAINT "TaskStageOutcome_workspaceId_taskStageId_fkey" FOREIGN KEY ("workspaceId", "taskStageId") REFERENCES "TaskStage"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStageOutcome" ADD CONSTRAINT "TaskStageOutcome_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
