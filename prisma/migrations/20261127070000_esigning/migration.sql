-- CreateEnum
CREATE TYPE "EsigningEnvelopeStatus" AS ENUM ('DRAFT', 'SENT', 'IN_PROGRESS', 'COMPLETED', 'VOIDED', 'DECLINED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "EsigningSigningOrder" AS ENUM ('PARALLEL', 'SEQUENTIAL', 'MIXED');

-- CreateEnum
CREATE TYPE "EsigningSigningGroup" AS ENUM ('A', 'B', 'C', 'D');

-- CreateEnum
CREATE TYPE "EsigningDocumentSourceKind" AS ENUM ('VAULT', 'GENERATED', 'SHAREPOINT', 'UPLOAD');

-- CreateEnum
CREATE TYPE "EsigningDocumentVisibility" AS ENUM ('EVERYONE', 'SIGNERS_ONLY');

-- CreateEnum
CREATE TYPE "EsigningIssuedArtifactKind" AS ENUM ('SIGNED_DOCUMENT', 'CERTIFICATE', 'DOCUMENT_WITH_CERTIFICATE', 'PACKAGE_DOCUMENTS', 'PACKAGE_DOCUMENTS_WITH_CERTIFICATE');

-- CreateEnum
CREATE TYPE "EsigningPdfGenerationStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "EsigningRecipientType" AS ENUM ('SIGNER', 'CC');

-- CreateEnum
CREATE TYPE "EsigningRecipientStatus" AS ENUM ('QUEUED', 'NOTIFIED', 'VIEWED', 'SIGNED', 'DECLINED');

-- CreateEnum
CREATE TYPE "EsigningRecipientAccessMode" AS ENUM ('EMAIL_LINK', 'EMAIL_WITH_CODE', 'MANUAL_LINK');

-- CreateEnum
CREATE TYPE "EsigningFieldType" AS ENUM ('SIGNATURE', 'INITIALS', 'DATE_SIGNED', 'NAME', 'TEXT', 'CHECKBOX', 'COMPANY', 'TITLE');

-- CreateEnum
CREATE TYPE "EsigningEnvelopeEventAction" AS ENUM ('CREATED', 'SENT', 'VIEWED', 'CONSENTED', 'SIGNED', 'DECLINED', 'VOIDED', 'CORRECTED', 'COMPLETED', 'REMINDER_SENT', 'EXPIRED', 'PDF_GENERATION_FAILED', 'ACCESS_CODE_SENT', 'ACCESS_CODE_LOCKED');

-- CreateEnum
CREATE TYPE "EsigningPostCompletionStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED_RETRYABLE', 'FAILED_PERMANENT');

-- CreateEnum
CREATE TYPE "EsigningEmailDeliveryKind" AS ENUM ('REQUEST', 'REMINDER', 'COMPLETION', 'DECLINED', 'PDF_FAILURE', 'EXPIRY_WARNING', 'EXPIRED', 'VOIDED');

-- CreateEnum
CREATE TYPE "EsigningEmailDeliveryAudience" AS ENUM ('RECIPIENT', 'SENDER', 'COPY');

-- CreateEnum
CREATE TYPE "EsigningEmailDeliveryStatus" AS ENUM ('PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED_RETRYABLE', 'FAILED_PERMANENT');

-- CreateEnum
CREATE TYPE "EsigningSharePointFilingStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED_RETRYABLE', 'FAILED_PERMANENT', 'REVIEW_REQUIRED');

-- CreateEnum
CREATE TYPE "EsigningSharePointDestinationKind" AS ENUM ('INTENDED', 'ORPHAN');

-- CreateEnum
CREATE TYPE "EsigningSharePointRoutingReason" AS ENUM ('TEMPLATE_ROUTE', 'NO_COMPANY_MAPPING', 'NO_TEMPLATE_PATH', 'MANUAL_DOCUMENT', 'COMPANY_FOLDER_UNAVAILABLE', 'DESTINATION_PATH_INVALID');

-- CreateTable
CREATE TABLE "EsigningEnvelope" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "emailSubject" TEXT,
    "message" TEXT,
    "completionCopyEmails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "EsigningEnvelopeStatus" NOT NULL DEFAULT 'DRAFT',
    "signingOrder" "EsigningSigningOrder" NOT NULL DEFAULT 'PARALLEL',
    "expiresAt" TIMESTAMP(3),
    "reminderStartDays" INTEGER,
    "reminderFrequencyDays" INTEGER,
    "expiryWarningDays" INTEGER,
    "certificateId" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "pdfGenerationStatus" "EsigningPdfGenerationStatus",
    "pdfGenerationAttempts" INTEGER NOT NULL DEFAULT 0,
    "pdfGenerationClaimedAt" TIMESTAMP(3),
    "pdfGenerationClaimId" VARCHAR(36),
    "pdfGenerationError" TEXT,
    "currentArtifactVersion" INTEGER,
    "autoFilingStatus" "EsigningPostCompletionStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "autoFilingAttempts" INTEGER NOT NULL DEFAULT 0,
    "autoFilingAvailableAt" TIMESTAMP(3),
    "autoFilingClaimedAt" TIMESTAMP(3),
    "autoFilingLeaseExpiresAt" TIMESTAMP(3),
    "autoFilingClaimToken" VARCHAR(36),
    "autoFilingError" TEXT,
    "consentVersion" TEXT NOT NULL DEFAULT '1.0',
    "consentDisclosureSnapshot" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "EsigningEnvelope_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningEnvelopeDocument" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "sourceKind" "EsigningDocumentSourceKind" NOT NULL,
    "visibility" "EsigningDocumentVisibility" NOT NULL DEFAULT 'EVERYONE',
    "vaultDocumentId" TEXT,
    "generatedDocumentId" TEXT,
    "storedFileId" TEXT,
    "sharePointDriveId" TEXT,
    "sharePointItemId" TEXT,
    "fileName" TEXT NOT NULL,
    "originalFileName" TEXT,
    "originalHash" TEXT NOT NULL,
    "pageCount" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EsigningEnvelopeDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningEnvelopeRecipient" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "contactId" TEXT,
    "type" "EsigningRecipientType" NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "signingOrder" INTEGER,
    "signingGroup" "EsigningSigningGroup",
    "status" "EsigningRecipientStatus" NOT NULL DEFAULT 'QUEUED',
    "accessMode" "EsigningRecipientAccessMode" NOT NULL DEFAULT 'MANUAL_LINK',
    "accessTokenHash" TEXT,
    "accessTokenEncrypted" TEXT,
    "sessionVersion" INTEGER NOT NULL DEFAULT 1,
    "accessCodeHash" TEXT,
    "accessCodeExpiresAt" TIMESTAMP(3),
    "accessCodeAttempts" INTEGER NOT NULL DEFAULT 0,
    "consentedAt" TIMESTAMP(3),
    "consentIp" TEXT,
    "consentUserAgent" TEXT,
    "viewedAt" TIMESTAMP(3),
    "signedAt" TIMESTAMP(3),
    "signedIp" TEXT,
    "signedUserAgent" TEXT,
    "declinedAt" TIMESTAMP(3),
    "declineReason" TEXT,
    "lastReminderAt" TIMESTAMP(3),
    "colorTag" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EsigningEnvelopeRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningRecipientDocument" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EsigningRecipientDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningEnvelopeEvent" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "recipientId" TEXT,
    "action" "EsigningEnvelopeEventAction" NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EsigningEnvelopeEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningIssuedArtifact" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "documentId" TEXT,
    "storedFileId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "kind" "EsigningIssuedArtifactKind" NOT NULL,
    "sha256" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "rendererVersion" INTEGER NOT NULL,
    "sourceDigests" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EsigningIssuedArtifact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningSharePointFiling" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "envelopeDocumentId" TEXT NOT NULL,
    "companyId" TEXT,
    "connectorId" TEXT NOT NULL,
    "destinationKind" "EsigningSharePointDestinationKind" NOT NULL,
    "routingReason" "EsigningSharePointRoutingReason" NOT NULL,
    "templateId" TEXT,
    "templateVersion" INTEGER,
    "configVersion" INTEGER NOT NULL,
    "companyNameSnapshot" TEXT,
    "documentTitleSnapshot" TEXT NOT NULL,
    "intendedCompanyDriveId" TEXT,
    "intendedCompanyFolderId" TEXT,
    "intendedRelativePath" TEXT,
    "orphanDriveId" TEXT NOT NULL,
    "orphanFolderItemId" TEXT NOT NULL,
    "resolvedDestinationDriveId" TEXT,
    "resolvedDestinationId" TEXT,
    "sourceSignedHash" TEXT,
    "sourceSize" INTEGER,
    "targetFileName" TEXT,
    "uploadedDriveId" TEXT,
    "uploadedItemId" TEXT,
    "uploadedWebUrl" TEXT,
    "uploadedFileName" TEXT,
    "status" "EsigningSharePointFilingStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimedAt" TIMESTAMP(3),
    "leaseExpiresAt" TIMESTAMP(3),
    "claimToken" VARCHAR(36),
    "lastErrorCode" VARCHAR(100),
    "lastError" VARCHAR(2000),
    "filedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" TEXT,
    "resolutionNote" VARCHAR(2000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EsigningSharePointFiling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningEmailDelivery" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "recipientId" TEXT,
    "audience" "EsigningEmailDeliveryAudience" NOT NULL,
    "kind" "EsigningEmailDeliveryKind" NOT NULL,
    "targetKey" TEXT NOT NULL,
    "toEmail" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" "EsigningEmailDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimedAt" TIMESTAMP(3),
    "leaseExpiresAt" TIMESTAMP(3),
    "claimToken" VARCHAR(36),
    "lastAttemptedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EsigningEmailDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningEmailDeliveryAttempt" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "deliveryId" TEXT NOT NULL,
    "toEmail" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "succeeded" BOOLEAN NOT NULL,
    "providerMessageId" TEXT,
    "error" TEXT,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EsigningEmailDeliveryAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningDocumentFieldDefinition" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "envelopeId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "type" "EsigningFieldType" NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "xPercent" DOUBLE PRECISION NOT NULL,
    "yPercent" DOUBLE PRECISION NOT NULL,
    "widthPercent" DOUBLE PRECISION NOT NULL,
    "heightPercent" DOUBLE PRECISION NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "label" TEXT,
    "placeholder" TEXT,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EsigningDocumentFieldDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsigningDocumentFieldValue" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "fieldDefinitionId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "value" TEXT,
    "signatureFileId" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "filledAt" TIMESTAMP(3),
    "signedAt" TIMESTAMP(3),
    "finalizedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EsigningDocumentFieldValue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelope_certificateId_key" ON "EsigningEnvelope"("certificateId");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_workspaceId_idx" ON "EsigningEnvelope"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_workspaceId_status_createdAt_idx" ON "EsigningEnvelope"("workspaceId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_workspaceId_createdById_status_createdAt_idx" ON "EsigningEnvelope"("workspaceId", "createdById", "status", "createdAt");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_workspaceId_companyId_idx" ON "EsigningEnvelope"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_workspaceId_deletedAt_idx" ON "EsigningEnvelope"("workspaceId", "deletedAt");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_workspaceId_status_expiresAt_idx" ON "EsigningEnvelope"("workspaceId", "status", "expiresAt");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_workspaceId_status_updatedAt_idx" ON "EsigningEnvelope"("workspaceId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "EsigningEnvelope_autoFilingStatus_autoFilingAvailableAt_idx" ON "EsigningEnvelope"("autoFilingStatus", "autoFilingAvailableAt");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelope_workspaceId_id_key" ON "EsigningEnvelope"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeDocument_workspaceId_idx" ON "EsigningEnvelopeDocument"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeDocument_workspaceId_envelopeId_idx" ON "EsigningEnvelopeDocument"("workspaceId", "envelopeId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeDocument_workspaceId_vaultDocumentId_idx" ON "EsigningEnvelopeDocument"("workspaceId", "vaultDocumentId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeDocument_workspaceId_generatedDocumentId_idx" ON "EsigningEnvelopeDocument"("workspaceId", "generatedDocumentId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeDocument_workspaceId_storedFileId_idx" ON "EsigningEnvelopeDocument"("workspaceId", "storedFileId");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeDocument_workspaceId_id_key" ON "EsigningEnvelopeDocument"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeDocument_envelopeId_sortOrder_key" ON "EsigningEnvelopeDocument"("envelopeId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeDocument_envelopeId_vaultDocumentId_key" ON "EsigningEnvelopeDocument"("envelopeId", "vaultDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeDocument_envelopeId_generatedDocumentId_key" ON "EsigningEnvelopeDocument"("envelopeId", "generatedDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeRecipient_accessTokenHash_key" ON "EsigningEnvelopeRecipient"("accessTokenHash");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeRecipient_workspaceId_idx" ON "EsigningEnvelopeRecipient"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeRecipient_workspaceId_envelopeId_signingOrd_idx" ON "EsigningEnvelopeRecipient"("workspaceId", "envelopeId", "signingOrder");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeRecipient_workspaceId_envelopeId_status_idx" ON "EsigningEnvelopeRecipient"("workspaceId", "envelopeId", "status");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeRecipient_workspaceId_contactId_idx" ON "EsigningEnvelopeRecipient"("workspaceId", "contactId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeRecipient_workspaceId_status_idx" ON "EsigningEnvelopeRecipient"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeRecipient_workspaceId_id_key" ON "EsigningEnvelopeRecipient"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeRecipient_envelopeId_email_type_key" ON "EsigningEnvelopeRecipient"("envelopeId", "email", "type");

-- CreateIndex
CREATE INDEX "EsigningRecipientDocument_workspaceId_idx" ON "EsigningRecipientDocument"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningRecipientDocument_workspaceId_envelopeId_idx" ON "EsigningRecipientDocument"("workspaceId", "envelopeId");

-- CreateIndex
CREATE INDEX "EsigningRecipientDocument_workspaceId_documentId_idx" ON "EsigningRecipientDocument"("workspaceId", "documentId");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningRecipientDocument_recipientId_documentId_key" ON "EsigningRecipientDocument"("recipientId", "documentId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeEvent_workspaceId_idx" ON "EsigningEnvelopeEvent"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeEvent_workspaceId_envelopeId_createdAt_idx" ON "EsigningEnvelopeEvent"("workspaceId", "envelopeId", "createdAt");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeEvent_workspaceId_recipientId_idx" ON "EsigningEnvelopeEvent"("workspaceId", "recipientId");

-- CreateIndex
CREATE INDEX "EsigningIssuedArtifact_workspaceId_idx" ON "EsigningIssuedArtifact"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningIssuedArtifact_workspaceId_envelopeId_version_idx" ON "EsigningIssuedArtifact"("workspaceId", "envelopeId", "version");

-- CreateIndex
CREATE INDEX "EsigningIssuedArtifact_sha256_idx" ON "EsigningIssuedArtifact"("sha256");

-- CreateIndex
CREATE INDEX "EsigningSharePointFiling_workspaceId_idx" ON "EsigningSharePointFiling"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningSharePointFiling_workspaceId_status_availableAt_idx" ON "EsigningSharePointFiling"("workspaceId", "status", "availableAt");

-- CreateIndex
CREATE INDEX "EsigningSharePointFiling_workspaceId_destinationKind_status_idx" ON "EsigningSharePointFiling"("workspaceId", "destinationKind", "status");

-- CreateIndex
CREATE INDEX "EsigningSharePointFiling_workspaceId_envelopeId_idx" ON "EsigningSharePointFiling"("workspaceId", "envelopeId");

-- CreateIndex
CREATE INDEX "EsigningSharePointFiling_status_availableAt_idx" ON "EsigningSharePointFiling"("status", "availableAt");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningSharePointFiling_workspaceId_envelopeDocumentId_key" ON "EsigningSharePointFiling"("workspaceId", "envelopeDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningSharePointFiling_connectorId_resolvedDestinationDri_key" ON "EsigningSharePointFiling"("connectorId", "resolvedDestinationDriveId", "resolvedDestinationId", "targetFileName");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningSharePointFiling_connectorId_uploadedDriveId_upload_key" ON "EsigningSharePointFiling"("connectorId", "uploadedDriveId", "uploadedItemId");

-- CreateIndex
CREATE INDEX "EsigningEmailDelivery_workspaceId_idx" ON "EsigningEmailDelivery"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningEmailDelivery_status_availableAt_idx" ON "EsigningEmailDelivery"("status", "availableAt");

-- CreateIndex
CREATE INDEX "EsigningEmailDelivery_status_leaseExpiresAt_idx" ON "EsigningEmailDelivery"("status", "leaseExpiresAt");

-- CreateIndex
CREATE INDEX "EsigningEmailDelivery_workspaceId_envelopeId_idx" ON "EsigningEmailDelivery"("workspaceId", "envelopeId");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEmailDelivery_workspaceId_id_key" ON "EsigningEmailDelivery"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEmailDelivery_envelopeId_kind_targetKey_key" ON "EsigningEmailDelivery"("envelopeId", "kind", "targetKey");

-- CreateIndex
CREATE INDEX "EsigningEmailDeliveryAttempt_workspaceId_idx" ON "EsigningEmailDeliveryAttempt"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningEmailDeliveryAttempt_deliveryId_attemptedAt_idx" ON "EsigningEmailDeliveryAttempt"("deliveryId", "attemptedAt");

-- CreateIndex
CREATE INDEX "EsigningDocumentFieldDefinition_workspaceId_idx" ON "EsigningDocumentFieldDefinition"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningDocumentFieldDefinition_workspaceId_envelopeId_reci_idx" ON "EsigningDocumentFieldDefinition"("workspaceId", "envelopeId", "recipientId");

-- CreateIndex
CREATE INDEX "EsigningDocumentFieldDefinition_workspaceId_documentId_page_idx" ON "EsigningDocumentFieldDefinition"("workspaceId", "documentId", "pageNumber");

-- CreateIndex
CREATE INDEX "EsigningDocumentFieldDefinition_workspaceId_recipientId_sor_idx" ON "EsigningDocumentFieldDefinition"("workspaceId", "recipientId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningDocumentFieldDefinition_workspaceId_id_key" ON "EsigningDocumentFieldDefinition"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "EsigningDocumentFieldValue_workspaceId_idx" ON "EsigningDocumentFieldValue"("workspaceId");

-- CreateIndex
CREATE INDEX "EsigningDocumentFieldValue_workspaceId_recipientId_finalize_idx" ON "EsigningDocumentFieldValue"("workspaceId", "recipientId", "finalizedAt");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningDocumentFieldValue_fieldDefinitionId_recipientId_key" ON "EsigningDocumentFieldValue"("fieldDefinitionId", "recipientId");

-- AddForeignKey
ALTER TABLE "EsigningEnvelope" ADD CONSTRAINT "EsigningEnvelope_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelope" ADD CONSTRAINT "EsigningEnvelope_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelope" ADD CONSTRAINT "EsigningEnvelope_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeDocument" ADD CONSTRAINT "EsigningEnvelopeDocument_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeDocument" ADD CONSTRAINT "EsigningEnvelopeDocument_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeDocument" ADD CONSTRAINT "EsigningEnvelopeDocument_workspaceId_vaultDocumentId_fkey" FOREIGN KEY ("workspaceId", "vaultDocumentId") REFERENCES "Document"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeDocument" ADD CONSTRAINT "EsigningEnvelopeDocument_workspaceId_generatedDocumentId_fkey" FOREIGN KEY ("workspaceId", "generatedDocumentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeDocument" ADD CONSTRAINT "EsigningEnvelopeDocument_workspaceId_storedFileId_fkey" FOREIGN KEY ("workspaceId", "storedFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeRecipient" ADD CONSTRAINT "EsigningEnvelopeRecipient_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeRecipient" ADD CONSTRAINT "EsigningEnvelopeRecipient_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeRecipient" ADD CONSTRAINT "EsigningEnvelopeRecipient_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningRecipientDocument" ADD CONSTRAINT "EsigningRecipientDocument_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningRecipientDocument" ADD CONSTRAINT "EsigningRecipientDocument_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningRecipientDocument" ADD CONSTRAINT "EsigningRecipientDocument_workspaceId_recipientId_fkey" FOREIGN KEY ("workspaceId", "recipientId") REFERENCES "EsigningEnvelopeRecipient"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningRecipientDocument" ADD CONSTRAINT "EsigningRecipientDocument_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "EsigningEnvelopeDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeEvent" ADD CONSTRAINT "EsigningEnvelopeEvent_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeEvent" ADD CONSTRAINT "EsigningEnvelopeEvent_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeEvent" ADD CONSTRAINT "EsigningEnvelopeEvent_workspaceId_recipientId_fkey" FOREIGN KEY ("workspaceId", "recipientId") REFERENCES "EsigningEnvelopeRecipient"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningIssuedArtifact" ADD CONSTRAINT "EsigningIssuedArtifact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningIssuedArtifact" ADD CONSTRAINT "EsigningIssuedArtifact_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningIssuedArtifact" ADD CONSTRAINT "EsigningIssuedArtifact_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "EsigningEnvelopeDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningIssuedArtifact" ADD CONSTRAINT "EsigningIssuedArtifact_workspaceId_storedFileId_fkey" FOREIGN KEY ("workspaceId", "storedFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_workspaceId_envelopeDocumentId_fkey" FOREIGN KEY ("workspaceId", "envelopeDocumentId") REFERENCES "EsigningEnvelopeDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEmailDelivery" ADD CONSTRAINT "EsigningEmailDelivery_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEmailDelivery" ADD CONSTRAINT "EsigningEmailDelivery_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEmailDelivery" ADD CONSTRAINT "EsigningEmailDelivery_workspaceId_recipientId_fkey" FOREIGN KEY ("workspaceId", "recipientId") REFERENCES "EsigningEnvelopeRecipient"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEmailDeliveryAttempt" ADD CONSTRAINT "EsigningEmailDeliveryAttempt_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEmailDeliveryAttempt" ADD CONSTRAINT "EsigningEmailDeliveryAttempt_workspaceId_deliveryId_fkey" FOREIGN KEY ("workspaceId", "deliveryId") REFERENCES "EsigningEmailDelivery"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldDefinition" ADD CONSTRAINT "EsigningDocumentFieldDefinition_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldDefinition" ADD CONSTRAINT "EsigningDocumentFieldDefinition_workspaceId_envelopeId_fkey" FOREIGN KEY ("workspaceId", "envelopeId") REFERENCES "EsigningEnvelope"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldDefinition" ADD CONSTRAINT "EsigningDocumentFieldDefinition_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "EsigningEnvelopeDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldDefinition" ADD CONSTRAINT "EsigningDocumentFieldDefinition_workspaceId_recipientId_fkey" FOREIGN KEY ("workspaceId", "recipientId") REFERENCES "EsigningEnvelopeRecipient"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldValue" ADD CONSTRAINT "EsigningDocumentFieldValue_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldValue" ADD CONSTRAINT "EsigningDocumentFieldValue_workspaceId_fieldDefinitionId_fkey" FOREIGN KEY ("workspaceId", "fieldDefinitionId") REFERENCES "EsigningDocumentFieldDefinition"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldValue" ADD CONSTRAINT "EsigningDocumentFieldValue_workspaceId_recipientId_fkey" FOREIGN KEY ("workspaceId", "recipientId") REFERENCES "EsigningEnvelopeRecipient"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningDocumentFieldValue" ADD CONSTRAINT "EsigningDocumentFieldValue_workspaceId_signatureFileId_fkey" FOREIGN KEY ("workspaceId", "signatureFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

