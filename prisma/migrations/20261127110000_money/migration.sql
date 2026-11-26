-- CreateEnum
CREATE TYPE "BillingDisposition" AS ENUM ('CONFIGURED', 'NOT_REQUIRED', 'UNREVIEWED');

-- CreateEnum
CREATE TYPE "BillingTiming" AS ENUM ('PREPAID', 'POSTPAID');

-- CreateEnum
CREATE TYPE "BillingFrequency" AS ENUM ('MONTHLY', 'QUARTERLY', 'SEMI_ANNUALLY', 'ANNUALLY', 'ONE_TIME', 'CUSTOM');

-- CreateEnum
CREATE TYPE "BillingOccurrenceStatus" AS ENUM ('OPEN', 'BILLED', 'WAIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BillingCoverageIssueSeverity" AS ENUM ('ERROR', 'WARNING');

-- CreateEnum
CREATE TYPE "BillingCoverageIssueType" AS ENUM ('MISSING_DISPOSITION', 'MISSING_FEE_LINES', 'MISSING_START_DATE', 'INVALID_CUSTOM_SCHEDULE', 'MISSING_SCHEDULE_PARAMETER', 'OCCURRENCE_GAP', 'INVALID_AMOUNT_OR_CURRENCY');

-- CreateEnum
CREATE TYPE "ServiceAgreementStatus" AS ENUM ('DRAFT', 'EFFECTIVE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ServiceAgreementActivationStatus" AS ENUM ('NOT_READY', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED_RETRYABLE', 'FAILED_PERMANENT');

-- CreateEnum
CREATE TYPE "ServiceAgreementActivationSource" AS ENUM ('ESIGNING', 'MANUAL');

-- CreateEnum
CREATE TYPE "GstTreatment" AS ENUM ('STANDARD_RATED', 'ZERO_RATED', 'EXEMPT', 'OUT_OF_SCOPE', 'REVERSE_CHARGE');

-- CreateEnum
CREATE TYPE "ExchangeRateSource" AS ENUM ('MAS_DAILY', 'IRAS_MONTHLY_AVG', 'MANUAL', 'PROVIDER_DEFAULT', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "RoundingMode" AS ENUM ('HALF_UP', 'HALF_EVEN', 'DOWN', 'UP');

-- CreateEnum
CREATE TYPE "ExchangeRateType" AS ENUM ('MAS_DAILY_RATE', 'MAS_MONTHLY_RATE', 'MANUAL_RATE');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AccountingProvider" AS ENUM ('XERO', 'QUICKBOOKS', 'MYOB', 'SAGE');

-- AlterTable
ALTER TABLE "ClientService" ADD COLUMN     "billingDisposition" "BillingDisposition" NOT NULL DEFAULT 'UNREVIEWED',
ADD COLUMN     "billingNotRequiredReason" VARCHAR(500);

-- CreateTable
CREATE TABLE "ServiceAgreement" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "generatedDocumentId" TEXT NOT NULL,
    "primaryCompanyId" TEXT NOT NULL,
    "authorizedRepresentativeSnapshots" JSONB NOT NULL,
    "signerContactIds" JSONB NOT NULL,
    "agreementDate" DATE NOT NULL,
    "effectiveDate" DATE,
    "termMonths" INTEGER NOT NULL DEFAULT 12,
    "status" "ServiceAgreementStatus" NOT NULL DEFAULT 'DRAFT',
    "signedAt" TIMESTAMP(3),
    "activatedAt" TIMESTAMP(3),
    "activationStatus" "ServiceAgreementActivationStatus" NOT NULL DEFAULT 'NOT_READY',
    "activationSource" "ServiceAgreementActivationSource",
    "activationAttemptCount" INTEGER NOT NULL DEFAULT 0,
    "activationAvailableAt" TIMESTAMP(3),
    "activationClaimedAt" TIMESTAMP(3),
    "activationLeaseExpiresAt" TIMESTAMP(3),
    "activationClaimToken" VARCHAR(36),
    "activationLastError" TEXT,
    "activationRequestedById" TEXT,
    "activationReason" VARCHAR(1000),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceAgreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceAgreementEntity" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "agreementId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "nameSnapshot" VARCHAR(255) NOT NULL,
    "uenSnapshot" VARCHAR(50) NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ServiceAgreementEntity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceAgreementItem" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "agreementId" TEXT NOT NULL,
    "serviceVariantId" TEXT NOT NULL,
    "variantVersion" INTEGER NOT NULL,
    "familyNameSnapshot" VARCHAR(200) NOT NULL,
    "variantNameSnapshot" VARCHAR(200) NOT NULL,
    "serviceCadence" "ServiceCadence" NOT NULL,
    "customCadenceLabel" VARCHAR(100),
    "sowPartialId" TEXT NOT NULL,
    "partialVersion" INTEGER NOT NULL,
    "partialContentSnapshot" TEXT NOT NULL,
    "partialPlaceholdersSnapshot" JSONB NOT NULL,
    "partialDependencySnapshot" JSONB NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "fieldValues" JSONB NOT NULL DEFAULT '{}',
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceAgreementItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceAgreementItemEntity" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "agreementEntityId" TEXT NOT NULL,

    CONSTRAINT "ServiceAgreementItemEntity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceAgreementFeeLine" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "agreementEntityId" TEXT NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "amountCents" BIGINT NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'SGD',
    "billingFrequency" "BillingFrequency" NOT NULL,
    "customFrequencyLabel" VARCHAR(100),
    "billingStartDate" DATE,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceAgreementFeeLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceVariantFeeTemplate" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "defaultAmountCents" BIGINT,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'SGD',
    "billingFrequency" "BillingFrequency" NOT NULL,
    "customFrequencyLabel" VARCHAR(100),
    "billingTiming" "BillingTiming" NOT NULL DEFAULT 'PREPAID',
    "postpaidTrigger" VARCHAR(60),
    "tieredPricing" JSONB,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceVariantFeeTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientServiceFeeLine" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "clientServiceId" TEXT NOT NULL,
    "sourceAgreementFeeLineId" TEXT,
    "description" VARCHAR(500) NOT NULL,
    "amountCents" BIGINT NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'SGD',
    "billingFrequency" "BillingFrequency" NOT NULL,
    "customFrequencyLabel" VARCHAR(100),
    "billingStartDate" DATE,
    "scheduleConfig" JSONB,
    "billingTiming" "BillingTiming" NOT NULL DEFAULT 'PREPAID',
    "postpaidTrigger" VARCHAR(60),
    "tieredPricing" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "deletedReason" VARCHAR(1000),
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientServiceFeeLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingOccurrence" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientServiceId" TEXT NOT NULL,
    "feeLineId" TEXT NOT NULL,
    "billingPeriodKey" VARCHAR(100) NOT NULL,
    "scheduleEntryKey" VARCHAR(64) NOT NULL DEFAULT '',
    "generationKey" VARCHAR(100) NOT NULL,
    "calculatedExpectedDate" DATE NOT NULL,
    "operativeExpectedDate" DATE NOT NULL,
    "dateOverridden" BOOLEAN NOT NULL DEFAULT false,
    "dateOverrideReason" VARCHAR(1000),
    "dateOverriddenAt" TIMESTAMP(3),
    "dateOverriddenById" TEXT,
    "baseAmountCents" BIGINT NOT NULL,
    "baseCurrency" VARCHAR(3) NOT NULL,
    "operativeAmountCents" BIGINT NOT NULL,
    "operativeCurrency" VARCHAR(3) NOT NULL,
    "quantity" DECIMAL(14,2),
    "valueOverridden" BOOLEAN NOT NULL DEFAULT false,
    "valueOverrideReason" VARCHAR(1000),
    "valueOverriddenAt" TIMESTAMP(3),
    "valueOverriddenById" TEXT,
    "status" "BillingOccurrenceStatus" NOT NULL DEFAULT 'OPEN',
    "billedDate" DATE,
    "markedBilledAt" TIMESTAMP(3),
    "markedBilledById" TEXT,
    "externalReference" VARCHAR(200),
    "notes" TEXT,
    "waivedAt" TIMESTAMP(3),
    "waivedById" TEXT,
    "waiverReason" VARCHAR(1000),
    "cancelledAt" TIMESTAMP(3),
    "cancelledById" TEXT,
    "cancellationReason" VARCHAR(1000),
    "cancellationReconciliationRequestId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillingOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingCoverageIssue" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientServiceId" TEXT NOT NULL,
    "feeLineId" TEXT,
    "type" "BillingCoverageIssueType" NOT NULL,
    "severity" "BillingCoverageIssueSeverity" NOT NULL,
    "issueKey" VARCHAR(64) NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "firstDetectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastDetectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillingCoverageIssue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExchangeRate" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "sourceCurrency" VARCHAR(3) NOT NULL,
    "targetCurrency" VARCHAR(3) NOT NULL DEFAULT 'SGD',
    "rate" DECIMAL(18,8) NOT NULL,
    "inverseRate" DECIMAL(18,8),
    "rateDate" DATE NOT NULL,
    "rateType" "ExchangeRateType" NOT NULL,
    "isManualOverride" BOOLEAN NOT NULL DEFAULT false,
    "manualReason" TEXT,
    "createdById" TEXT,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceRef" TEXT,
    "sourceHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChartOfAccount" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "accountType" "AccountType" NOT NULL,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "parentId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isTaxApplicable" BOOLEAN NOT NULL DEFAULT true,
    "isHeader" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ChartOfAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChartOfAccountsMapping" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "provider" "AccountingProvider" NOT NULL,
    "externalCode" TEXT,
    "externalId" TEXT,
    "externalName" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "syncStatus" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChartOfAccountsMapping_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServiceAgreement_workspaceId_idx" ON "ServiceAgreement"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceAgreement_workspaceId_status_updatedAt_idx" ON "ServiceAgreement"("workspaceId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "ServiceAgreement_workspaceId_primaryCompanyId_idx" ON "ServiceAgreement"("workspaceId", "primaryCompanyId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreement_workspaceId_id_key" ON "ServiceAgreement"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreement_workspaceId_generatedDocumentId_key" ON "ServiceAgreement"("workspaceId", "generatedDocumentId");

-- CreateIndex
CREATE INDEX "ServiceAgreementEntity_workspaceId_idx" ON "ServiceAgreementEntity"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceAgreementEntity_workspaceId_companyId_idx" ON "ServiceAgreementEntity"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "ServiceAgreementEntity_agreementId_displayOrder_idx" ON "ServiceAgreementEntity"("agreementId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreementEntity_workspaceId_id_key" ON "ServiceAgreementEntity"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreementEntity_agreementId_companyId_key" ON "ServiceAgreementEntity"("agreementId", "companyId");

-- CreateIndex
CREATE INDEX "ServiceAgreementItem_workspaceId_idx" ON "ServiceAgreementItem"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceAgreementItem_workspaceId_agreementId_displayOrder_idx" ON "ServiceAgreementItem"("workspaceId", "agreementId", "displayOrder");

-- CreateIndex
CREATE INDEX "ServiceAgreementItem_workspaceId_serviceVariantId_idx" ON "ServiceAgreementItem"("workspaceId", "serviceVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreementItem_workspaceId_id_key" ON "ServiceAgreementItem"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ServiceAgreementItemEntity_workspaceId_idx" ON "ServiceAgreementItemEntity"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceAgreementItemEntity_workspaceId_agreementEntityId_idx" ON "ServiceAgreementItemEntity"("workspaceId", "agreementEntityId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreementItemEntity_workspaceId_id_key" ON "ServiceAgreementItemEntity"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreementItemEntity_itemId_agreementEntityId_key" ON "ServiceAgreementItemEntity"("itemId", "agreementEntityId");

-- CreateIndex
CREATE INDEX "ServiceAgreementFeeLine_workspaceId_idx" ON "ServiceAgreementFeeLine"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceAgreementFeeLine_workspaceId_itemId_displayOrder_idx" ON "ServiceAgreementFeeLine"("workspaceId", "itemId", "displayOrder");

-- CreateIndex
CREATE INDEX "ServiceAgreementFeeLine_workspaceId_agreementEntityId_idx" ON "ServiceAgreementFeeLine"("workspaceId", "agreementEntityId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceAgreementFeeLine_workspaceId_id_key" ON "ServiceAgreementFeeLine"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ServiceVariantFeeTemplate_workspaceId_idx" ON "ServiceVariantFeeTemplate"("workspaceId");

-- CreateIndex
CREATE INDEX "ServiceVariantFeeTemplate_workspaceId_variantId_displayOrde_idx" ON "ServiceVariantFeeTemplate"("workspaceId", "variantId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceVariantFeeTemplate_workspaceId_id_key" ON "ServiceVariantFeeTemplate"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ClientServiceFeeLine_workspaceId_idx" ON "ClientServiceFeeLine"("workspaceId");

-- CreateIndex
CREATE INDEX "ClientServiceFeeLine_workspaceId_clientServiceId_displayOrd_idx" ON "ClientServiceFeeLine"("workspaceId", "clientServiceId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ClientServiceFeeLine_workspaceId_id_key" ON "ClientServiceFeeLine"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ClientServiceFeeLine_workspaceId_id_clientServiceId_key" ON "ClientServiceFeeLine"("workspaceId", "id", "clientServiceId");

-- CreateIndex
CREATE UNIQUE INDEX "ClientServiceFeeLine_workspaceId_clientServiceId_sourceAgre_key" ON "ClientServiceFeeLine"("workspaceId", "clientServiceId", "sourceAgreementFeeLineId");

-- CreateIndex
CREATE INDEX "BillingOccurrence_workspaceId_idx" ON "BillingOccurrence"("workspaceId");

-- CreateIndex
CREATE INDEX "BillingOccurrence_workspaceId_operativeExpectedDate_status_idx" ON "BillingOccurrence"("workspaceId", "operativeExpectedDate", "status");

-- CreateIndex
CREATE INDEX "BillingOccurrence_workspaceId_companyId_operativeExpectedDa_idx" ON "BillingOccurrence"("workspaceId", "companyId", "operativeExpectedDate", "status");

-- CreateIndex
CREATE INDEX "BillingOccurrence_workspaceId_clientServiceId_operativeExpe_idx" ON "BillingOccurrence"("workspaceId", "clientServiceId", "operativeExpectedDate");

-- CreateIndex
CREATE UNIQUE INDEX "BillingOccurrence_workspaceId_id_key" ON "BillingOccurrence"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "BillingOccurrence_workspaceId_feeLineId_billingPeriodKey_sc_key" ON "BillingOccurrence"("workspaceId", "feeLineId", "billingPeriodKey", "scheduleEntryKey", "generationKey");

-- CreateIndex
CREATE INDEX "BillingCoverageIssue_workspaceId_idx" ON "BillingCoverageIssue"("workspaceId");

-- CreateIndex
CREATE INDEX "BillingCoverageIssue_workspaceId_clientServiceId_resolvedAt_idx" ON "BillingCoverageIssue"("workspaceId", "clientServiceId", "resolvedAt");

-- CreateIndex
CREATE INDEX "BillingCoverageIssue_workspaceId_companyId_severity_resolve_idx" ON "BillingCoverageIssue"("workspaceId", "companyId", "severity", "resolvedAt");

-- CreateIndex
CREATE UNIQUE INDEX "BillingCoverageIssue_workspaceId_id_key" ON "BillingCoverageIssue"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ExchangeRate_workspaceId_idx" ON "ExchangeRate"("workspaceId");

-- CreateIndex
CREATE INDEX "ExchangeRate_workspaceId_sourceCurrency_targetCurrency_rate_idx" ON "ExchangeRate"("workspaceId", "sourceCurrency", "targetCurrency", "rateDate");

-- CreateIndex
CREATE INDEX "ExchangeRate_workspaceId_sourceCurrency_rateDate_idx" ON "ExchangeRate"("workspaceId", "sourceCurrency", "rateDate");

-- CreateIndex
CREATE INDEX "ExchangeRate_workspaceId_rateDate_idx" ON "ExchangeRate"("workspaceId", "rateDate");

-- CreateIndex
CREATE UNIQUE INDEX "ExchangeRate_workspaceId_id_key" ON "ExchangeRate"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ExchangeRate_workspaceId_sourceCurrency_targetCurrency_rate_key" ON "ExchangeRate"("workspaceId", "sourceCurrency", "targetCurrency", "rateDate", "rateType");

-- CreateIndex
CREATE INDEX "ChartOfAccount_workspaceId_idx" ON "ChartOfAccount"("workspaceId");

-- CreateIndex
CREATE INDEX "ChartOfAccount_workspaceId_companyId_idx" ON "ChartOfAccount"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "ChartOfAccount_workspaceId_accountType_idx" ON "ChartOfAccount"("workspaceId", "accountType");

-- CreateIndex
CREATE INDEX "ChartOfAccount_workspaceId_parentId_idx" ON "ChartOfAccount"("workspaceId", "parentId");

-- CreateIndex
CREATE INDEX "ChartOfAccount_workspaceId_status_deletedAt_idx" ON "ChartOfAccount"("workspaceId", "status", "deletedAt");

-- CreateIndex
CREATE INDEX "ChartOfAccount_workspaceId_companyId_status_deletedAt_idx" ON "ChartOfAccount"("workspaceId", "companyId", "status", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChartOfAccount_workspaceId_id_key" ON "ChartOfAccount"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ChartOfAccount_workspaceId_companyId_code_key" ON "ChartOfAccount"("workspaceId", "companyId", "code");

-- CreateIndex
CREATE INDEX "ChartOfAccountsMapping_workspaceId_idx" ON "ChartOfAccountsMapping"("workspaceId");

-- CreateIndex
CREATE INDEX "ChartOfAccountsMapping_workspaceId_companyId_provider_idx" ON "ChartOfAccountsMapping"("workspaceId", "companyId", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "ChartOfAccountsMapping_workspaceId_id_key" ON "ChartOfAccountsMapping"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ChartOfAccountsMapping_workspaceId_accountId_companyId_prov_key" ON "ChartOfAccountsMapping"("workspaceId", "accountId", "companyId", "provider");

-- AddForeignKey
ALTER TABLE "ServiceAgreement" ADD CONSTRAINT "ServiceAgreement_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreement" ADD CONSTRAINT "ServiceAgreement_workspaceId_generatedDocumentId_fkey" FOREIGN KEY ("workspaceId", "generatedDocumentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreement" ADD CONSTRAINT "ServiceAgreement_workspaceId_primaryCompanyId_fkey" FOREIGN KEY ("workspaceId", "primaryCompanyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreement" ADD CONSTRAINT "ServiceAgreement_activationRequestedById_fkey" FOREIGN KEY ("activationRequestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementEntity" ADD CONSTRAINT "ServiceAgreementEntity_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementEntity" ADD CONSTRAINT "ServiceAgreementEntity_workspaceId_agreementId_fkey" FOREIGN KEY ("workspaceId", "agreementId") REFERENCES "ServiceAgreement"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementEntity" ADD CONSTRAINT "ServiceAgreementEntity_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementItem" ADD CONSTRAINT "ServiceAgreementItem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementItem" ADD CONSTRAINT "ServiceAgreementItem_workspaceId_agreementId_fkey" FOREIGN KEY ("workspaceId", "agreementId") REFERENCES "ServiceAgreement"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementItem" ADD CONSTRAINT "ServiceAgreementItem_workspaceId_serviceVariantId_fkey" FOREIGN KEY ("workspaceId", "serviceVariantId") REFERENCES "ServiceVariant"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementItem" ADD CONSTRAINT "ServiceAgreementItem_workspaceId_sowPartialId_fkey" FOREIGN KEY ("workspaceId", "sowPartialId") REFERENCES "TemplatePartial"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementItemEntity" ADD CONSTRAINT "ServiceAgreementItemEntity_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementItemEntity" ADD CONSTRAINT "ServiceAgreementItemEntity_workspaceId_itemId_fkey" FOREIGN KEY ("workspaceId", "itemId") REFERENCES "ServiceAgreementItem"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementItemEntity" ADD CONSTRAINT "ServiceAgreementItemEntity_workspaceId_agreementEntityId_fkey" FOREIGN KEY ("workspaceId", "agreementEntityId") REFERENCES "ServiceAgreementEntity"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementFeeLine" ADD CONSTRAINT "ServiceAgreementFeeLine_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementFeeLine" ADD CONSTRAINT "ServiceAgreementFeeLine_workspaceId_itemId_fkey" FOREIGN KEY ("workspaceId", "itemId") REFERENCES "ServiceAgreementItem"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceAgreementFeeLine" ADD CONSTRAINT "ServiceAgreementFeeLine_workspaceId_agreementEntityId_fkey" FOREIGN KEY ("workspaceId", "agreementEntityId") REFERENCES "ServiceAgreementEntity"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariantFeeTemplate" ADD CONSTRAINT "ServiceVariantFeeTemplate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariantFeeTemplate" ADD CONSTRAINT "ServiceVariantFeeTemplate_workspaceId_variantId_fkey" FOREIGN KEY ("workspaceId", "variantId") REFERENCES "ServiceVariant"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceFeeLine" ADD CONSTRAINT "ClientServiceFeeLine_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceFeeLine" ADD CONSTRAINT "ClientServiceFeeLine_workspaceId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId") REFERENCES "ClientService"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientServiceFeeLine" ADD CONSTRAINT "ClientServiceFeeLine_workspaceId_sourceAgreementFeeLineId_fkey" FOREIGN KEY ("workspaceId", "sourceAgreementFeeLineId") REFERENCES "ServiceAgreementFeeLine"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_workspaceId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId") REFERENCES "ClientService"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_workspaceId_feeLineId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "feeLineId", "clientServiceId") REFERENCES "ClientServiceFeeLine"("workspaceId", "id", "clientServiceId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_dateOverriddenById_fkey" FOREIGN KEY ("dateOverriddenById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_valueOverriddenById_fkey" FOREIGN KEY ("valueOverriddenById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_markedBilledById_fkey" FOREIGN KEY ("markedBilledById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_waivedById_fkey" FOREIGN KEY ("waivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingCoverageIssue" ADD CONSTRAINT "BillingCoverageIssue_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingCoverageIssue" ADD CONSTRAINT "BillingCoverageIssue_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingCoverageIssue" ADD CONSTRAINT "BillingCoverageIssue_workspaceId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId") REFERENCES "ClientService"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingCoverageIssue" ADD CONSTRAINT "BillingCoverageIssue_workspaceId_feeLineId_clientServiceId_fkey" FOREIGN KEY ("workspaceId", "feeLineId", "clientServiceId") REFERENCES "ClientServiceFeeLine"("workspaceId", "id", "clientServiceId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "ExchangeRate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "ExchangeRate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccount" ADD CONSTRAINT "ChartOfAccount_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccount" ADD CONSTRAINT "ChartOfAccount_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccount" ADD CONSTRAINT "ChartOfAccount_workspaceId_parentId_fkey" FOREIGN KEY ("workspaceId", "parentId") REFERENCES "ChartOfAccount"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccount" ADD CONSTRAINT "ChartOfAccount_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccountsMapping" ADD CONSTRAINT "ChartOfAccountsMapping_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccountsMapping" ADD CONSTRAINT "ChartOfAccountsMapping_workspaceId_accountId_fkey" FOREIGN KEY ("workspaceId", "accountId") REFERENCES "ChartOfAccount"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccountsMapping" ADD CONSTRAINT "ChartOfAccountsMapping_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChartOfAccountsMapping" ADD CONSTRAINT "ChartOfAccountsMapping_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientService" ADD CONSTRAINT "ClientService_workspaceId_agreementId_fkey" FOREIGN KEY ("workspaceId", "agreementId") REFERENCES "ServiceAgreement"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientService" ADD CONSTRAINT "ClientService_workspaceId_agreementItemId_fkey" FOREIGN KEY ("workspaceId", "agreementItemId") REFERENCES "ServiceAgreementItem"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

