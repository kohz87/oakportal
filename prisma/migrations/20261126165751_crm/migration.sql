-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('PRIVATE_LIMITED', 'EXEMPTED_PRIVATE_LIMITED', 'PUBLIC_LIMITED', 'PUBLIC_COMPANY_LIMITED_BY_GUARANTEE', 'SOLE_PROPRIETORSHIP', 'PARTNERSHIP', 'LIMITED_PARTNERSHIP', 'LIMITED_LIABILITY_PARTNERSHIP', 'FOREIGN_COMPANY', 'VARIABLE_CAPITAL_COMPANY', 'OTHER');

-- CreateEnum
CREATE TYPE "CompanyStatus" AS ENUM ('LIVE', 'STRUCK_OFF', 'WINDING_UP', 'DISSOLVED', 'IN_LIQUIDATION', 'IN_RECEIVERSHIP', 'AMALGAMATED', 'CONVERTED', 'OTHER');

-- CreateEnum
CREATE TYPE "CompanyStage" AS ENUM ('PROSPECT', 'ONBOARDING', 'ACTIVE', 'DORMANT', 'CEASED');

-- CreateEnum
CREATE TYPE "RiskRating" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'NOT_RATED');

-- CreateEnum
CREATE TYPE "AddressType" AS ENUM ('REGISTERED_OFFICE', 'MAILING', 'RESIDENTIAL', 'BUSINESS');

-- CreateEnum
CREATE TYPE "ContactType" AS ENUM ('INDIVIDUAL', 'CORPORATE');

-- CreateEnum
CREATE TYPE "IdentificationType" AS ENUM ('NRIC', 'FIN', 'PASSPORT', 'UEN', 'OTHER');

-- CreateEnum
CREATE TYPE "ContactGender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateEnum
CREATE TYPE "ContactDetailType" AS ENUM ('EMAIL', 'PHONE', 'WEBSITE', 'OTHER');

-- CreateEnum
CREATE TYPE "OfficerRole" AS ENUM ('DIRECTOR', 'MANAGING_DIRECTOR', 'ALTERNATE_DIRECTOR', 'NOMINEE_DIRECTOR', 'SECRETARY', 'CEO', 'CFO', 'AUDITOR', 'LIQUIDATOR', 'RECEIVER', 'JUDICIAL_MANAGER');

-- CreateEnum
CREATE TYPE "CommunicationDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "CommunicationChannel" AS ENUM ('EMAIL_CHANNEL', 'PORTAL_MESSAGE_CHANNEL', 'SMS_CHANNEL');

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "uen" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "displayAlias" VARCHAR(10),
    "formerName" TEXT,
    "dateOfNameChange" TIMESTAMP(3),
    "entityType" "EntityType" NOT NULL DEFAULT 'PRIVATE_LIMITED',
    "status" "CompanyStatus" NOT NULL DEFAULT 'LIVE',
    "stage" "CompanyStage" NOT NULL DEFAULT 'PROSPECT',
    "riskRating" "RiskRating" NOT NULL DEFAULT 'NOT_RATED',
    "ownerUserId" TEXT,
    "statusDate" TIMESTAMP(3),
    "incorporationDate" TIMESTAMP(3),
    "registrationDate" TIMESTAMP(3),
    "dateOfAddress" TIMESTAMP(3),
    "primarySsicCode" TEXT,
    "primarySsicDescription" TEXT,
    "secondarySsicCode" TEXT,
    "secondarySsicDescription" TEXT,
    "financialYearEndDay" INTEGER,
    "financialYearEndMonth" INTEGER,
    "fyeAsAtLastAr" TIMESTAMP(3),
    "homeCurrency" TEXT DEFAULT 'SGD',
    "lastAgmDate" TIMESTAMP(3),
    "lastArFiledDate" TIMESTAMP(3),
    "accountsDueDate" TIMESTAMP(3),
    "paidUpCapitalCurrency" TEXT DEFAULT 'SGD',
    "paidUpCapitalCents" BIGINT,
    "issuedCapitalCurrency" TEXT DEFAULT 'SGD',
    "issuedCapitalCents" BIGINT,
    "hasCharges" BOOLEAN NOT NULL DEFAULT false,
    "currentOfficerCount" INTEGER NOT NULL DEFAULT 0,
    "currentShareholderCount" INTEGER NOT NULL DEFAULT 0,
    "activeChargeCount" INTEGER NOT NULL DEFAULT 0,
    "documentCount" INTEGER NOT NULL DEFAULT 0,
    "hasPoc" BOOLEAN NOT NULL DEFAULT false,
    "isGstRegistered" BOOLEAN NOT NULL DEFAULT false,
    "gstRegistrationNumber" TEXT,
    "gstRegistrationDate" TIMESTAMP(3),
    "isRegisteredCharity" BOOLEAN NOT NULL DEFAULT false,
    "charityRegistrationDate" TIMESTAMP(3),
    "charityUEN" TEXT,
    "isIPC" BOOLEAN NOT NULL DEFAULT false,
    "ipcEffectiveDate" TIMESTAMP(3),
    "ipcExpiryDate" TIMESTAMP(3),
    "annualReceiptsOrExpenditureCents" BIGINT,
    "screeningStatus" TEXT,
    "screenedAt" TIMESTAMP(3),
    "aggregateRevision" INTEGER NOT NULL DEFAULT 0,
    "taskIntegrationContext" JSONB,
    "deletedAt" TIMESTAMP(3),
    "deletedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyFormerName" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "formerName" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "sourceDocumentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyFormerName_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyAddress" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "addressType" "AddressType" NOT NULL,
    "block" TEXT,
    "streetName" TEXT NOT NULL,
    "level" TEXT,
    "unit" TEXT,
    "buildingName" TEXT,
    "postalCode" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'SINGAPORE',
    "fullAddress" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3),
    "effectiveTo" TIMESTAMP(3),
    "isCurrent" BOOLEAN NOT NULL DEFAULT true,
    "sourceDocumentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanySharePointFolder" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "driveId" TEXT NOT NULL,
    "folderItemId" TEXT NOT NULL,
    "folderName" TEXT NOT NULL,
    "folderWebUrl" TEXT NOT NULL,
    "lastVerifiedAt" TIMESTAMP(3),
    "verifiedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanySharePointFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteTab" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'General',
    "content" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "companyId" TEXT,
    "contactId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NoteTab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contact" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "contactType" "ContactType" NOT NULL DEFAULT 'INDIVIDUAL',
    "firstName" TEXT,
    "lastName" TEXT,
    "fullName" TEXT NOT NULL,
    "canonicalName" TEXT,
    "alias" TEXT,
    "canonicalAlias" TEXT,
    "identificationType" "IdentificationType",
    "idNumberEncrypted" TEXT,
    "idNumberLast4" TEXT,
    "idNumberHash" TEXT,
    "nationality" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "gender" "ContactGender",
    "corporateName" TEXT,
    "corporateUen" TEXT,
    "fullAddress" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactDetail" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "contactId" TEXT,
    "companyId" TEXT,
    "detailType" "ContactDetailType" NOT NULL,
    "value" TEXT NOT NULL,
    "label" TEXT,
    "purposes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isPoc" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactDetail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyContact" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isPoc" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CompanyContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactDuplicateDecision" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "leftContactId" TEXT NOT NULL,
    "rightContactId" TEXT NOT NULL,
    "leftFingerprint" TEXT NOT NULL,
    "rightFingerprint" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "decidedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactDuplicateDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactMergeOperation" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "masterContactId" TEXT NOT NULL,
    "masterSnapshot" JSONB NOT NULL,
    "sourceContactIds" TEXT[],
    "sourceSnapshots" JSONB NOT NULL,
    "fingerprints" JSONB NOT NULL,
    "fieldDecisions" JSONB NOT NULL,
    "movedRecordCounts" JSONB NOT NULL,
    "matchingReasons" JSONB NOT NULL,
    "approvedById" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactMergeOperation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserCompanyAssignment" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCompanyAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Communication" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientRequestId" TEXT,
    "direction" "CommunicationDirection" NOT NULL,
    "channel" "CommunicationChannel" NOT NULL,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "fromUserId" TEXT,
    "fromClientUserId" TEXT,
    "toEmails" TEXT[],
    "externalMessageId" TEXT,
    "threadId" TEXT,
    "sentAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Communication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcraEntity" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "uen" TEXT NOT NULL,
    "entityName" TEXT NOT NULL,
    "entityStatus" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "companyTypeDescription" TEXT,
    "registrationIncorporateDate" TEXT,
    "block" TEXT,
    "streetName" TEXT,
    "levelNo" TEXT,
    "unitNo" TEXT,
    "buildingName" TEXT,
    "postalCode" TEXT,
    "address" TEXT,
    "accountDueDate" TEXT,
    "annualReturnDate" TEXT,
    "primarySsicCode" TEXT,
    "primarySsicDescription" TEXT,
    "secondarySsicCode" TEXT,
    "secondarySsicDescription" TEXT,
    "noOfOfficers" TEXT,
    "formerEntityName1" TEXT,
    "uenOfAuditFirm1" TEXT,
    "dataAsOf" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcraEntity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcraSyncState" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "workspaceId" TEXT NOT NULL,
    "collectionLastUpdatedAt" TEXT,
    "entityCount" INTEGER NOT NULL DEFAULT 0,
    "lastStartedAt" TIMESTAMP(3),
    "lastCompletedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcraSyncState_pkey" PRIMARY KEY ("workspaceId","id")
);

-- CreateTable
CREATE TABLE "CompanyOfficer" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contactId" TEXT,
    "role" "OfficerRole" NOT NULL,
    "name" TEXT NOT NULL,
    "identificationType" "IdentificationType",
    "idNumberEncrypted" TEXT,
    "idNumberLast4" TEXT,
    "idNumberHash" TEXT,
    "nationality" TEXT,
    "address" TEXT,
    "appointmentDate" TIMESTAMP(3),
    "cessationDate" TIMESTAMP(3),
    "isCurrent" BOOLEAN NOT NULL DEFAULT true,
    "sourceDocumentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyOfficer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShareCapital" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "shareClass" TEXT NOT NULL DEFAULT 'ORDINARY',
    "currency" TEXT NOT NULL DEFAULT 'SGD',
    "numberOfShares" INTEGER NOT NULL,
    "parValue" DECIMAL(18,4),
    "totalValueCents" BIGINT NOT NULL,
    "isPaidUp" BOOLEAN NOT NULL DEFAULT true,
    "isTreasury" BOOLEAN NOT NULL DEFAULT false,
    "effectiveDate" TIMESTAMP(3),
    "sourceDocumentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShareCapital_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyShareholder" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contactId" TEXT,
    "name" TEXT NOT NULL,
    "shareholderType" "ContactType" NOT NULL DEFAULT 'INDIVIDUAL',
    "isNominee" BOOLEAN NOT NULL DEFAULT false,
    "identificationType" "IdentificationType",
    "idNumberEncrypted" TEXT,
    "idNumberLast4" TEXT,
    "idNumberHash" TEXT,
    "nationality" TEXT,
    "placeOfOrigin" TEXT,
    "address" TEXT,
    "shareClass" TEXT NOT NULL DEFAULT 'ORDINARY',
    "numberOfShares" INTEGER NOT NULL,
    "percentageHeld" DECIMAL(5,2),
    "currency" TEXT NOT NULL DEFAULT 'SGD',
    "allotmentDate" TIMESTAMP(3),
    "transferDate" TIMESTAMP(3),
    "isCurrent" BOOLEAN NOT NULL DEFAULT true,
    "sourceDocumentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyShareholder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyAuditor" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "appointmentDate" TIMESTAMP(3),
    "sourceDocumentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyAuditor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyCharge" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "chargeHolderId" TEXT,
    "chargeNumber" TEXT,
    "chargeType" TEXT,
    "description" TEXT,
    "chargeHolderName" TEXT NOT NULL,
    "amountSecuredCents" BIGINT,
    "amountSecuredText" TEXT,
    "currency" TEXT DEFAULT 'SGD',
    "registrationDate" TIMESTAMP(3),
    "dischargeDate" TIMESTAMP(3),
    "isFullyDischarged" BOOLEAN NOT NULL DEFAULT false,
    "sourceDocumentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyCharge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Company_workspaceId_idx" ON "Company"("workspaceId");

-- CreateIndex
CREATE INDEX "Company_workspaceId_deletedAt_idx" ON "Company"("workspaceId", "deletedAt");

-- CreateIndex
CREATE INDEX "Company_workspaceId_status_idx" ON "Company"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "Company_workspaceId_stage_idx" ON "Company"("workspaceId", "stage");

-- CreateIndex
CREATE INDEX "Company_workspaceId_ownerUserId_idx" ON "Company"("workspaceId", "ownerUserId");

-- CreateIndex
CREATE INDEX "Company_workspaceId_name_idx" ON "Company"("workspaceId", "name");

-- CreateIndex
CREATE INDEX "Company_workspaceId_entityType_idx" ON "Company"("workspaceId", "entityType");

-- CreateIndex
CREATE INDEX "Company_workspaceId_accountsDueDate_idx" ON "Company"("workspaceId", "accountsDueDate");

-- CreateIndex
CREATE INDEX "Company_workspaceId_createdAt_idx" ON "Company"("workspaceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Company_workspaceId_uen_key" ON "Company"("workspaceId", "uen");

-- CreateIndex
CREATE UNIQUE INDEX "Company_workspaceId_id_key" ON "Company"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "CompanyFormerName_workspaceId_idx" ON "CompanyFormerName"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyFormerName_workspaceId_companyId_idx" ON "CompanyFormerName"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "CompanyAddress_workspaceId_idx" ON "CompanyAddress"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyAddress_workspaceId_companyId_isCurrent_idx" ON "CompanyAddress"("workspaceId", "companyId", "isCurrent");

-- CreateIndex
CREATE INDEX "CompanyAddress_workspaceId_companyId_isCurrent_addressType_idx" ON "CompanyAddress"("workspaceId", "companyId", "isCurrent", "addressType");

-- CreateIndex
CREATE INDEX "CompanySharePointFolder_workspaceId_idx" ON "CompanySharePointFolder"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanySharePointFolder_workspaceId_companyId_key" ON "CompanySharePointFolder"("workspaceId", "companyId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanySharePointFolder_workspaceId_connectorId_driveId_fol_key" ON "CompanySharePointFolder"("workspaceId", "connectorId", "driveId", "folderItemId");

-- CreateIndex
CREATE INDEX "NoteTab_workspaceId_idx" ON "NoteTab"("workspaceId");

-- CreateIndex
CREATE INDEX "NoteTab_workspaceId_companyId_idx" ON "NoteTab"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "NoteTab_workspaceId_contactId_idx" ON "NoteTab"("workspaceId", "contactId");

-- CreateIndex
CREATE INDEX "NoteTab_workspaceId_order_idx" ON "NoteTab"("workspaceId", "order");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_idx" ON "Contact"("workspaceId");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_idNumberHash_idx" ON "Contact"("workspaceId", "idNumberHash");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_fullName_idx" ON "Contact"("workspaceId", "fullName");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_corporateUen_idx" ON "Contact"("workspaceId", "corporateUen");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_deletedAt_idx" ON "Contact"("workspaceId", "deletedAt");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_contactType_isActive_idx" ON "Contact"("workspaceId", "contactType", "isActive");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_contactType_deletedAt_canonicalName_idx" ON "Contact"("workspaceId", "contactType", "deletedAt", "canonicalName");

-- CreateIndex
CREATE INDEX "Contact_workspaceId_contactType_deletedAt_canonicalAlias_idx" ON "Contact"("workspaceId", "contactType", "deletedAt", "canonicalAlias");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_workspaceId_identificationType_idNumberHash_key" ON "Contact"("workspaceId", "identificationType", "idNumberHash");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_workspaceId_id_key" ON "Contact"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ContactDetail_workspaceId_idx" ON "ContactDetail"("workspaceId");

-- CreateIndex
CREATE INDEX "ContactDetail_workspaceId_contactId_idx" ON "ContactDetail"("workspaceId", "contactId");

-- CreateIndex
CREATE INDEX "ContactDetail_workspaceId_companyId_idx" ON "ContactDetail"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "ContactDetail_workspaceId_detailType_deletedAt_idx" ON "ContactDetail"("workspaceId", "detailType", "deletedAt");

-- CreateIndex
CREATE INDEX "ContactDetail_workspaceId_deletedAt_idx" ON "ContactDetail"("workspaceId", "deletedAt");

-- CreateIndex
CREATE INDEX "CompanyContact_workspaceId_idx" ON "CompanyContact"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyContact_workspaceId_companyId_idx" ON "CompanyContact"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "CompanyContact_workspaceId_contactId_idx" ON "CompanyContact"("workspaceId", "contactId");

-- CreateIndex
CREATE INDEX "CompanyContact_workspaceId_deletedAt_idx" ON "CompanyContact"("workspaceId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyContact_workspaceId_companyId_contactId_relationship_key" ON "CompanyContact"("workspaceId", "companyId", "contactId", "relationship");

-- CreateIndex
CREATE INDEX "ContactDuplicateDecision_workspaceId_idx" ON "ContactDuplicateDecision"("workspaceId");

-- CreateIndex
CREATE INDEX "ContactDuplicateDecision_workspaceId_updatedAt_idx" ON "ContactDuplicateDecision"("workspaceId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ContactDuplicateDecision_workspaceId_leftContactId_rightCon_key" ON "ContactDuplicateDecision"("workspaceId", "leftContactId", "rightContactId");

-- CreateIndex
CREATE INDEX "ContactMergeOperation_workspaceId_idx" ON "ContactMergeOperation"("workspaceId");

-- CreateIndex
CREATE INDEX "ContactMergeOperation_workspaceId_approvedAt_idx" ON "ContactMergeOperation"("workspaceId", "approvedAt");

-- CreateIndex
CREATE INDEX "ContactMergeOperation_workspaceId_masterContactId_idx" ON "ContactMergeOperation"("workspaceId", "masterContactId");

-- CreateIndex
CREATE UNIQUE INDEX "ContactMergeOperation_workspaceId_idempotencyKey_key" ON "ContactMergeOperation"("workspaceId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "UserCompanyAssignment_workspaceId_idx" ON "UserCompanyAssignment"("workspaceId");

-- CreateIndex
CREATE INDEX "UserCompanyAssignment_workspaceId_companyId_idx" ON "UserCompanyAssignment"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "UserCompanyAssignment_userId_idx" ON "UserCompanyAssignment"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserCompanyAssignment_userId_companyId_key" ON "UserCompanyAssignment"("userId", "companyId");

-- CreateIndex
CREATE INDEX "Communication_workspaceId_idx" ON "Communication"("workspaceId");

-- CreateIndex
CREATE INDEX "Communication_workspaceId_companyId_idx" ON "Communication"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "Communication_workspaceId_clientRequestId_idx" ON "Communication"("workspaceId", "clientRequestId");

-- CreateIndex
CREATE INDEX "Communication_workspaceId_threadId_idx" ON "Communication"("workspaceId", "threadId");

-- CreateIndex
CREATE INDEX "AcraEntity_workspaceId_idx" ON "AcraEntity"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "AcraEntity_workspaceId_uen_key" ON "AcraEntity"("workspaceId", "uen");

-- CreateIndex
CREATE INDEX "AcraSyncState_workspaceId_idx" ON "AcraSyncState"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyOfficer_workspaceId_idx" ON "CompanyOfficer"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyOfficer_workspaceId_companyId_isCurrent_idx" ON "CompanyOfficer"("workspaceId", "companyId", "isCurrent");

-- CreateIndex
CREATE INDEX "CompanyOfficer_workspaceId_contactId_idx" ON "CompanyOfficer"("workspaceId", "contactId");

-- CreateIndex
CREATE INDEX "CompanyOfficer_workspaceId_role_idx" ON "CompanyOfficer"("workspaceId", "role");

-- CreateIndex
CREATE INDEX "CompanyOfficer_workspaceId_name_isCurrent_idx" ON "CompanyOfficer"("workspaceId", "name", "isCurrent");

-- CreateIndex
CREATE INDEX "CompanyOfficer_workspaceId_idNumberHash_idx" ON "CompanyOfficer"("workspaceId", "idNumberHash");

-- CreateIndex
CREATE INDEX "ShareCapital_workspaceId_idx" ON "ShareCapital"("workspaceId");

-- CreateIndex
CREATE INDEX "ShareCapital_workspaceId_companyId_idx" ON "ShareCapital"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "ShareCapital_workspaceId_companyId_effectiveDate_idx" ON "ShareCapital"("workspaceId", "companyId", "effectiveDate" DESC);

-- CreateIndex
CREATE INDEX "CompanyShareholder_workspaceId_idx" ON "CompanyShareholder"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyShareholder_workspaceId_companyId_isCurrent_idx" ON "CompanyShareholder"("workspaceId", "companyId", "isCurrent");

-- CreateIndex
CREATE INDEX "CompanyShareholder_workspaceId_contactId_idx" ON "CompanyShareholder"("workspaceId", "contactId");

-- CreateIndex
CREATE INDEX "CompanyShareholder_workspaceId_name_isCurrent_idx" ON "CompanyShareholder"("workspaceId", "name", "isCurrent");

-- CreateIndex
CREATE INDEX "CompanyShareholder_workspaceId_companyId_isCurrent_numberOf_idx" ON "CompanyShareholder"("workspaceId", "companyId", "isCurrent", "numberOfShares");

-- CreateIndex
CREATE INDEX "CompanyShareholder_workspaceId_idNumberHash_idx" ON "CompanyShareholder"("workspaceId", "idNumberHash");

-- CreateIndex
CREATE INDEX "CompanyAuditor_workspaceId_idx" ON "CompanyAuditor"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyAuditor_workspaceId_companyId_key" ON "CompanyAuditor"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "CompanyCharge_workspaceId_idx" ON "CompanyCharge"("workspaceId");

-- CreateIndex
CREATE INDEX "CompanyCharge_workspaceId_companyId_isFullyDischarged_regis_idx" ON "CompanyCharge"("workspaceId", "companyId", "isFullyDischarged", "registrationDate");

-- CreateIndex
CREATE INDEX "CompanyCharge_workspaceId_chargeHolderId_idx" ON "CompanyCharge"("workspaceId", "chargeHolderId");

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyFormerName" ADD CONSTRAINT "CompanyFormerName_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyFormerName" ADD CONSTRAINT "CompanyFormerName_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyAddress" ADD CONSTRAINT "CompanyAddress_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyAddress" ADD CONSTRAINT "CompanyAddress_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanySharePointFolder" ADD CONSTRAINT "CompanySharePointFolder_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanySharePointFolder" ADD CONSTRAINT "CompanySharePointFolder_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanySharePointFolder" ADD CONSTRAINT "CompanySharePointFolder_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteTab" ADD CONSTRAINT "NoteTab_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteTab" ADD CONSTRAINT "NoteTab_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteTab" ADD CONSTRAINT "NoteTab_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactDetail" ADD CONSTRAINT "ContactDetail_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactDetail" ADD CONSTRAINT "ContactDetail_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactDetail" ADD CONSTRAINT "ContactDetail_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyContact" ADD CONSTRAINT "CompanyContact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyContact" ADD CONSTRAINT "CompanyContact_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyContact" ADD CONSTRAINT "CompanyContact_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactDuplicateDecision" ADD CONSTRAINT "ContactDuplicateDecision_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactDuplicateDecision" ADD CONSTRAINT "ContactDuplicateDecision_workspaceId_leftContactId_fkey" FOREIGN KEY ("workspaceId", "leftContactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactDuplicateDecision" ADD CONSTRAINT "ContactDuplicateDecision_workspaceId_rightContactId_fkey" FOREIGN KEY ("workspaceId", "rightContactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactMergeOperation" ADD CONSTRAINT "ContactMergeOperation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactMergeOperation" ADD CONSTRAINT "ContactMergeOperation_workspaceId_masterContactId_fkey" FOREIGN KEY ("workspaceId", "masterContactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCompanyAssignment" ADD CONSTRAINT "UserCompanyAssignment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCompanyAssignment" ADD CONSTRAINT "UserCompanyAssignment_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCompanyAssignment" ADD CONSTRAINT "UserCompanyAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Communication" ADD CONSTRAINT "Communication_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Communication" ADD CONSTRAINT "Communication_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcraEntity" ADD CONSTRAINT "AcraEntity_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcraSyncState" ADD CONSTRAINT "AcraSyncState_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyOfficer" ADD CONSTRAINT "CompanyOfficer_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyOfficer" ADD CONSTRAINT "CompanyOfficer_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyOfficer" ADD CONSTRAINT "CompanyOfficer_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareCapital" ADD CONSTRAINT "ShareCapital_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareCapital" ADD CONSTRAINT "ShareCapital_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyShareholder" ADD CONSTRAINT "CompanyShareholder_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyShareholder" ADD CONSTRAINT "CompanyShareholder_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyShareholder" ADD CONSTRAINT "CompanyShareholder_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyAuditor" ADD CONSTRAINT "CompanyAuditor_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyAuditor" ADD CONSTRAINT "CompanyAuditor_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyCharge" ADD CONSTRAINT "CompanyCharge_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyCharge" ADD CONSTRAINT "CompanyCharge_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyCharge" ADD CONSTRAINT "CompanyCharge_workspaceId_chargeHolderId_fkey" FOREIGN KEY ("workspaceId", "chargeHolderId") REFERENCES "Contact"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

