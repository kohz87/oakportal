-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('ACCOUNTS_PAYABLE', 'ACCOUNTS_RECEIVABLE', 'TREASURY', 'TAX_COMPLIANCE', 'PAYROLL', 'CORPORATE_SECRETARIAL', 'CONTRACTS', 'FINANCIAL_REPORTS', 'INSURANCE', 'CORRESPONDENCE', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentSubCategory" AS ENUM ('VENDOR_INVOICE', 'VENDOR_CREDIT_NOTE', 'PURCHASE_ORDER', 'DELIVERY_NOTE', 'VENDOR_STATEMENT', 'VENDOR_QUOTATION', 'OTHERS_ACCOUNTS_PAYABLE', 'SALES_INVOICE', 'SALES_CREDIT_NOTE', 'SALES_ORDER', 'DELIVERY_ORDER', 'CUSTOMER_STATEMENT', 'OTHERS_ACCOUNTS_RECEIVABLE', 'BANK_STATEMENT', 'BANK_ADVICE', 'PAYMENT_VOUCHER', 'RECEIPT_VOUCHER', 'LOAN_DOCUMENT', 'OTHERS_TREASURY', 'GST_RETURN', 'INCOME_TAX', 'OTHERS_TAX_COMPLIANCE', 'PAYSLIP', 'CPF_SUBMISSION', 'IR8A', 'EXPENSE_CLAIM', 'OTHERS_PAYROLL', 'BIZFILE', 'RESOLUTION', 'REGISTER', 'INCORPORATION', 'ANNUAL_RETURN', 'MEETING_MINUTES', 'OTHERS_CORPORATE_SECRETARIAL', 'VENDOR_CONTRACT', 'CUSTOMER_CONTRACT', 'EMPLOYMENT_CONTRACT', 'LEASE_AGREEMENT', 'OTHERS_CONTRACTS', 'FINANCIAL_STATEMENT', 'MANAGEMENT_REPORT', 'AUDIT_REPORT', 'OTHERS_FINANCIAL_REPORTS', 'INSURANCE_POLICY', 'INSURANCE_CLAIM', 'OTHERS_INSURANCE', 'LETTER', 'EMAIL', 'OTHERS_CORRESPONDENCE', 'MISCELLANEOUS', 'SUPPORTING_DOCUMENT');

-- CreateEnum
CREATE TYPE "PipelineStatus" AS ENUM ('UPLOADED', 'QUEUED', 'PROCESSING', 'SPLIT_PENDING', 'SPLIT_DONE', 'EXTRACTION_DONE', 'FAILED_RETRYABLE', 'FAILED_PERMANENT', 'DEAD_LETTER');

-- CreateEnum
CREATE TYPE "ProcessingPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "UploadSource" AS ENUM ('WEB', 'EMAIL', 'API', 'CLIENT_PORTAL');

-- CreateEnum
CREATE TYPE "DuplicateStatus" AS ENUM ('NONE', 'SUSPECTED', 'CONFIRMED', 'REJECTED');

-- CreateEnum
CREATE TYPE "DerivedFileKind" AS ENUM ('CHILD_PDF', 'THUMBNAIL', 'REDACTED_PDF');

-- CreateEnum
CREATE TYPE "DuplicateAction" AS ENUM ('CONFIRM_DUPLICATE', 'REJECT_DUPLICATE', 'MARK_AS_NEW_VERSION');

-- CreateEnum
CREATE TYPE "DocumentLinkType" AS ENUM ('PO_TO_DN', 'PO_TO_INVOICE', 'DN_TO_INVOICE', 'INVOICE_TO_CN', 'INVOICE_TO_DN_ADJ', 'QUOTE_TO_PO', 'CONTRACT_TO_PO', 'RELATED');

-- CreateEnum
CREATE TYPE "TagColor" AS ENUM ('GRAY', 'RED', 'ORANGE', 'AMBER', 'GREEN', 'TEAL', 'BLUE', 'INDIGO', 'PURPLE', 'PINK');

-- CreateEnum
CREATE TYPE "DocumentTemplateCategory" AS ENUM ('RESOLUTION', 'CONTRACT', 'LETTER', 'MINUTES', 'NOTICE', 'CERTIFICATE', 'OTHER');

-- CreateEnum
CREATE TYPE "TemplatePartialCategory" AS ENUM ('AGREEMENT', 'RESOLUTION', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentTemplateCompositionType" AS ENUM ('STANDARD', 'SERVICE_AGREEMENT', 'RESOLUTION');

-- CreateEnum
CREATE TYPE "GeneratedDocumentStatus" AS ENUM ('DRAFT', 'FINALIZED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "DocumentGenerationBatchStatus" AS ENUM ('DRAFT', 'PARTIAL', 'COMPLETED');

-- CreateEnum
CREATE TYPE "DocumentGenerationBatchItemStatus" AS ENUM ('NOT_STARTED', 'NEEDS_INPUT', 'PREVIEWED', 'READY', 'GENERATING', 'GENERATED', 'FAILED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "DocumentCommentStatus" AS ENUM ('OPEN', 'RESOLVED');

-- CreateEnum
CREATE TYPE "ClientRequestStatus" AS ENUM ('REQUEST_PENDING', 'REQUEST_IN_PROGRESS', 'REQUEST_WAITING_CLIENT', 'REQUEST_RESOLVED', 'REQUEST_CANCELLED');

-- CreateEnum
CREATE TYPE "RequestPriority" AS ENUM ('PRIORITY_LOW', 'PRIORITY_NORMAL', 'PRIORITY_HIGH', 'PRIORITY_URGENT');

-- CreateEnum
CREATE TYPE "DocumentPageSize" AS ENUM ('A4', 'LETTER');

-- CreateEnum
CREATE TYPE "DocumentRequestItemStatus" AS ENUM ('WAITING', 'UPLOADING', 'RECEIVED');

-- CreateTable
CREATE TABLE "GeneratedDocument" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "templateId" TEXT,
    "templateVersion" INTEGER,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "sharePointRelativeFolderPathSnapshot" TEXT,
    "companyId" TEXT,
    "title" VARCHAR(300) NOT NULL,
    "content" TEXT NOT NULL,
    "contentJson" JSONB,
    "status" "GeneratedDocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "finalizedAt" TIMESTAMP(3),
    "finalizedById" TEXT,
    "unfinalizedAt" TIMESTAMP(3),
    "signedAt" TIMESTAMP(3),
    "useLetterhead" BOOLEAN NOT NULL DEFAULT true,
    "placeholderData" JSONB,
    "metadata" JSONB,
    "docxFileId" TEXT,
    "pdfFileId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "GeneratedDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentSection" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "anchor" VARCHAR(100) NOT NULL,
    "order" INTEGER NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "pageBreakBefore" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentGenerationBatch" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "primaryCompanyId" TEXT,
    "createdById" TEXT NOT NULL,
    "activeItemId" TEXT,
    "currentStage" INTEGER NOT NULL DEFAULT 0,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "status" "DocumentGenerationBatchStatus" NOT NULL DEFAULT 'DRAFT',
    "masterFieldValues" JSONB NOT NULL DEFAULT '{}',
    "taskContext" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DocumentGenerationBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentGenerationBatchItem" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "generatedDocumentId" TEXT NOT NULL,
    "templateVersion" INTEGER NOT NULL,
    "displayOrder" INTEGER NOT NULL,
    "status" "DocumentGenerationBatchItemStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "configuration" JSONB NOT NULL DEFAULT '{}',
    "previewContent" TEXT,
    "editedContent" TEXT,
    "editedContentJson" JSONB,
    "previewFingerprint" VARCHAR(64),
    "reviewedFingerprint" VARCHAR(64),
    "validationDiagnostics" JSONB,
    "lastError" JSONB,
    "generationAttemptId" VARCHAR(36),
    "generationClaimedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentGenerationBatchItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentComment" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "userId" TEXT,
    "guestName" VARCHAR(100),
    "guestEmail" VARCHAR(255),
    "content" VARCHAR(1000) NOT NULL,
    "selectionStart" INTEGER,
    "selectionEnd" INTEGER,
    "selectedText" TEXT,
    "parentId" TEXT,
    "status" "DocumentCommentStatus" NOT NULL DEFAULT 'OPEN',
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "hiddenAt" TIMESTAMP(3),
    "hiddenById" TEXT,
    "hiddenReason" VARCHAR(255),
    "ipAddress" VARCHAR(45),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DocumentComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentDraft" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "contentJson" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientRequest" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "message" TEXT,
    "dueDate" DATE,
    "status" "ClientRequestStatus" NOT NULL DEFAULT 'REQUEST_PENDING',
    "priority" "RequestPriority" NOT NULL DEFAULT 'PRIORITY_NORMAL',
    "publicTokenHash" TEXT NOT NULL,
    "tokenCreatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "reminderIntervalDays" INTEGER NOT NULL DEFAULT 3,
    "nextReminderAt" TIMESTAMP(3),
    "lastReminderAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentRequestRecipient" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "contactId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "notifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentRequestRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentRequestItem" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "DocumentRequestItemStatus" NOT NULL DEFAULT 'WAITING',
    "fulfilledDocumentId" TEXT,
    "fulfilledByName" TEXT,
    "fulfilledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentRequestItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentTemplate" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "category" "DocumentTemplateCategory" NOT NULL DEFAULT 'OTHER',
    "compositionType" "DocumentTemplateCompositionType" NOT NULL DEFAULT 'STANDARD',
    "pageSize" "DocumentPageSize" NOT NULL DEFAULT 'A4',
    "content" TEXT NOT NULL,
    "contentJson" JSONB,
    "placeholders" JSONB NOT NULL DEFAULT '[]',
    "sharePointRelativeFolderPath" TEXT,
    "resolutionPreset" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DocumentTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplatePartial" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "displayName" VARCHAR(200),
    "header" VARCHAR(200),
    "description" TEXT,
    "content" TEXT NOT NULL,
    "contentJson" JSONB,
    "placeholders" JSONB NOT NULL DEFAULT '[]',
    "category" "TemplatePartialCategory" NOT NULL DEFAULT 'OTHER',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "TemplatePartial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceLetterhead" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "headerHtml" TEXT,
    "footerHtml" TEXT,
    "headerImageFileId" TEXT,
    "footerImageFileId" TEXT,
    "logoFileId" TEXT,
    "pageMargins" JSONB NOT NULL DEFAULT '{"top": 25, "left": 20, "right": 20, "bottom": 25}',
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkspaceLetterhead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentTemplatePreset" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "normalizedName" VARCHAR(100) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentTemplatePreset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentTemplatePresetItem" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "presetId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL,

    CONSTRAINT "DocumentTemplatePresetItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT,
    "fileId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "category" "DocumentCategory",
    "subCategory" "DocumentSubCategory",
    "fileName" TEXT NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "uploadedById" TEXT,
    "uploadedByName" TEXT,
    "extractedAt" TIMESTAMP(3),
    "extractionStatus" TEXT DEFAULT 'PENDING',
    "extractionError" TEXT,
    "extractedData" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "sourceRevision" INTEGER NOT NULL DEFAULT 0,
    "isLatest" BOOLEAN NOT NULL DEFAULT true,
    "previousVersionId" TEXT,
    "deletedAt" TIMESTAMP(3),
    "deletedReason" TEXT,
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessingDocument" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "pageCount" INTEGER,
    "fileHash" TEXT,
    "perceptualHash" TEXT,
    "isEncryptedPdf" BOOLEAN NOT NULL DEFAULT false,
    "isPasswordProtected" BOOLEAN NOT NULL DEFAULT false,
    "contentTypeDetected" TEXT,
    "pipelineStatus" "PipelineStatus" NOT NULL DEFAULT 'UPLOADED',
    "processingPriority" "ProcessingPriority" NOT NULL DEFAULT 'NORMAL',
    "slaDeadline" TIMESTAMP(3),
    "lastError" JSONB,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "firstErrorAt" TIMESTAMP(3),
    "canRetry" BOOLEAN NOT NULL DEFAULT true,
    "nextRetryAt" TIMESTAMP(3),
    "deadLetterAt" TIMESTAMP(3),
    "duplicateStatus" "DuplicateStatus" NOT NULL DEFAULT 'NONE',
    "duplicateOfId" TEXT,
    "duplicateScore" DOUBLE PRECISION,
    "duplicateReason" TEXT,
    "uploadSource" "UploadSource" NOT NULL DEFAULT 'WEB',
    "legalHold" BOOLEAN NOT NULL DEFAULT false,
    "retentionUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProcessingDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentPage" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "processingDocumentId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "renderDpi" INTEGER NOT NULL DEFAULT 200,
    "imageFileId" TEXT,
    "imageFingerprint" TEXT,
    "widthPx" INTEGER NOT NULL,
    "heightPx" INTEGER NOT NULL,
    "rotationDeg" INTEGER NOT NULL DEFAULT 0,
    "text" TEXT,
    "ocrProvider" TEXT,
    "ocrJson" JSONB,
    "textAcquisitionDecision" TEXT,
    "textAcquisitionSignals" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentTag" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT,
    "name" TEXT NOT NULL,
    "color" "TagColor" NOT NULL DEFAULT 'GRAY',
    "description" TEXT,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessingDocumentTag" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "processingDocumentId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "addedById" TEXT NOT NULL,

    CONSTRAINT "ProcessingDocumentTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentLink" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "sourceDocumentId" TEXT NOT NULL,
    "targetDocumentId" TEXT NOT NULL,
    "linkType" "DocumentLinkType" NOT NULL,
    "notes" TEXT,
    "linkedById" TEXT NOT NULL,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentContactLink" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "role" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentContactLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuplicateDecision" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "processingDocumentId" TEXT NOT NULL,
    "suspectedOfId" TEXT NOT NULL,
    "decision" "DuplicateAction" NOT NULL,
    "reason" TEXT,
    "decidedById" TEXT NOT NULL,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuplicateDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentStateEvent" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "processingDocumentId" TEXT NOT NULL,
    "companyId" TEXT,
    "eventType" TEXT NOT NULL,
    "fromState" TEXT,
    "toState" TEXT,
    "reason" TEXT,
    "metadata" JSONB,
    "actorUserId" TEXT,
    "actorServiceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentStateEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentDerivedFile" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "processingDocumentId" TEXT NOT NULL,
    "companyId" TEXT,
    "kind" "DerivedFileKind" NOT NULL,
    "fileId" TEXT NOT NULL,
    "fingerprint" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentDerivedFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GeneratedDocument_workspaceId_idx" ON "GeneratedDocument"("workspaceId");

-- CreateIndex
CREATE INDEX "GeneratedDocument_workspaceId_templateId_idx" ON "GeneratedDocument"("workspaceId", "templateId");

-- CreateIndex
CREATE INDEX "GeneratedDocument_workspaceId_companyId_status_idx" ON "GeneratedDocument"("workspaceId", "companyId", "status");

-- CreateIndex
CREATE INDEX "GeneratedDocument_workspaceId_status_updatedAt_idx" ON "GeneratedDocument"("workspaceId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "GeneratedDocument_workspaceId_deletedAt_idx" ON "GeneratedDocument"("workspaceId", "deletedAt");

-- CreateIndex
CREATE INDEX "GeneratedDocument_workspaceId_companyId_signedAt_idx" ON "GeneratedDocument"("workspaceId", "companyId", "signedAt");

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedDocument_workspaceId_id_key" ON "GeneratedDocument"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentSection_workspaceId_idx" ON "DocumentSection"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentSection_workspaceId_documentId_order_idx" ON "DocumentSection"("workspaceId", "documentId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentSection_workspaceId_id_key" ON "DocumentSection"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatch_workspaceId_idx" ON "DocumentGenerationBatch"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatch_workspaceId_status_updatedAt_idx" ON "DocumentGenerationBatch"("workspaceId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatch_workspaceId_primaryCompanyId_idx" ON "DocumentGenerationBatch"("workspaceId", "primaryCompanyId");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatch_workspaceId_deletedAt_idx" ON "DocumentGenerationBatch"("workspaceId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentGenerationBatch_workspaceId_id_key" ON "DocumentGenerationBatch"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatchItem_workspaceId_idx" ON "DocumentGenerationBatchItem"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatchItem_workspaceId_batchId_displayOrde_idx" ON "DocumentGenerationBatchItem"("workspaceId", "batchId", "displayOrder");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatchItem_workspaceId_status_generationCl_idx" ON "DocumentGenerationBatchItem"("workspaceId", "status", "generationClaimedAt");

-- CreateIndex
CREATE INDEX "DocumentGenerationBatchItem_workspaceId_templateId_idx" ON "DocumentGenerationBatchItem"("workspaceId", "templateId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentGenerationBatchItem_workspaceId_id_key" ON "DocumentGenerationBatchItem"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentGenerationBatchItem_workspaceId_generatedDocumentId_key" ON "DocumentGenerationBatchItem"("workspaceId", "generatedDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentGenerationBatchItem_batchId_displayOrder_key" ON "DocumentGenerationBatchItem"("batchId", "displayOrder");

-- CreateIndex
CREATE INDEX "DocumentComment_workspaceId_idx" ON "DocumentComment"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentComment_workspaceId_documentId_idx" ON "DocumentComment"("workspaceId", "documentId");

-- CreateIndex
CREATE INDEX "DocumentComment_workspaceId_userId_idx" ON "DocumentComment"("workspaceId", "userId");

-- CreateIndex
CREATE INDEX "DocumentComment_workspaceId_parentId_idx" ON "DocumentComment"("workspaceId", "parentId");

-- CreateIndex
CREATE INDEX "DocumentComment_workspaceId_status_idx" ON "DocumentComment"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "DocumentComment_workspaceId_ipAddress_createdAt_idx" ON "DocumentComment"("workspaceId", "ipAddress", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentComment_workspaceId_id_key" ON "DocumentComment"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentDraft_workspaceId_idx" ON "DocumentDraft"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentDraft_workspaceId_documentId_idx" ON "DocumentDraft"("workspaceId", "documentId");

-- CreateIndex
CREATE INDEX "DocumentDraft_workspaceId_userId_createdAt_idx" ON "DocumentDraft"("workspaceId", "userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentDraft_workspaceId_id_key" ON "DocumentDraft"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ClientRequest_publicTokenHash_key" ON "ClientRequest"("publicTokenHash");

-- CreateIndex
CREATE INDEX "ClientRequest_workspaceId_idx" ON "ClientRequest"("workspaceId");

-- CreateIndex
CREATE INDEX "ClientRequest_workspaceId_companyId_status_idx" ON "ClientRequest"("workspaceId", "companyId", "status");

-- CreateIndex
CREATE INDEX "ClientRequest_workspaceId_status_nextReminderAt_idx" ON "ClientRequest"("workspaceId", "status", "nextReminderAt");

-- CreateIndex
CREATE UNIQUE INDEX "ClientRequest_workspaceId_id_key" ON "ClientRequest"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentRequestRecipient_workspaceId_idx" ON "DocumentRequestRecipient"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentRequestRecipient_workspaceId_contactId_idx" ON "DocumentRequestRecipient"("workspaceId", "contactId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentRequestRecipient_workspaceId_id_key" ON "DocumentRequestRecipient"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentRequestRecipient_requestId_email_key" ON "DocumentRequestRecipient"("requestId", "email");

-- CreateIndex
CREATE INDEX "DocumentRequestItem_workspaceId_idx" ON "DocumentRequestItem"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentRequestItem_workspaceId_requestId_idx" ON "DocumentRequestItem"("workspaceId", "requestId");

-- CreateIndex
CREATE INDEX "DocumentRequestItem_workspaceId_status_idx" ON "DocumentRequestItem"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentRequestItem_workspaceId_id_key" ON "DocumentRequestItem"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentRequestItem_requestId_displayOrder_key" ON "DocumentRequestItem"("requestId", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentRequestItem_workspaceId_fulfilledDocumentId_key" ON "DocumentRequestItem"("workspaceId", "fulfilledDocumentId");

-- CreateIndex
CREATE INDEX "DocumentTemplate_workspaceId_idx" ON "DocumentTemplate"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentTemplate_workspaceId_category_idx" ON "DocumentTemplate"("workspaceId", "category");

-- CreateIndex
CREATE INDEX "DocumentTemplate_workspaceId_isActive_idx" ON "DocumentTemplate"("workspaceId", "isActive");

-- CreateIndex
CREATE INDEX "DocumentTemplate_workspaceId_deletedAt_idx" ON "DocumentTemplate"("workspaceId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplate_workspaceId_id_key" ON "DocumentTemplate"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "TemplatePartial_workspaceId_idx" ON "TemplatePartial"("workspaceId");

-- CreateIndex
CREATE INDEX "TemplatePartial_workspaceId_category_idx" ON "TemplatePartial"("workspaceId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "TemplatePartial_workspaceId_id_key" ON "TemplatePartial"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TemplatePartial_workspaceId_name_key" ON "TemplatePartial"("workspaceId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceLetterhead_workspaceId_key" ON "WorkspaceLetterhead"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceLetterhead_workspaceId_id_key" ON "WorkspaceLetterhead"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentTemplatePreset_workspaceId_idx" ON "DocumentTemplatePreset"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentTemplatePreset_workspaceId_updatedAt_idx" ON "DocumentTemplatePreset"("workspaceId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplatePreset_workspaceId_id_key" ON "DocumentTemplatePreset"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplatePreset_workspaceId_normalizedName_key" ON "DocumentTemplatePreset"("workspaceId", "normalizedName");

-- CreateIndex
CREATE INDEX "DocumentTemplatePresetItem_workspaceId_idx" ON "DocumentTemplatePresetItem"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentTemplatePresetItem_workspaceId_templateId_idx" ON "DocumentTemplatePresetItem"("workspaceId", "templateId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplatePresetItem_workspaceId_id_key" ON "DocumentTemplatePresetItem"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplatePresetItem_presetId_displayOrder_key" ON "DocumentTemplatePresetItem"("presetId", "displayOrder");

-- CreateIndex
CREATE INDEX "Document_workspaceId_idx" ON "Document"("workspaceId");

-- CreateIndex
CREATE INDEX "Document_workspaceId_companyId_deletedAt_idx" ON "Document"("workspaceId", "companyId", "deletedAt");

-- CreateIndex
CREATE INDEX "Document_workspaceId_companyId_isLatest_createdAt_idx" ON "Document"("workspaceId", "companyId", "isLatest", "createdAt");

-- CreateIndex
CREATE INDEX "Document_workspaceId_documentType_idx" ON "Document"("workspaceId", "documentType");

-- CreateIndex
CREATE INDEX "Document_workspaceId_fileId_idx" ON "Document"("workspaceId", "fileId");

-- CreateIndex
CREATE INDEX "Document_workspaceId_uploadedById_idx" ON "Document"("workspaceId", "uploadedById");

-- CreateIndex
CREATE UNIQUE INDEX "Document_workspaceId_id_key" ON "Document"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ProcessingDocument_workspaceId_idx" ON "ProcessingDocument"("workspaceId");

-- CreateIndex
CREATE INDEX "ProcessingDocument_workspaceId_pipelineStatus_idx" ON "ProcessingDocument"("workspaceId", "pipelineStatus");

-- CreateIndex
CREATE INDEX "ProcessingDocument_workspaceId_pipelineStatus_nextRetryAt_idx" ON "ProcessingDocument"("workspaceId", "pipelineStatus", "nextRetryAt");

-- CreateIndex
CREATE INDEX "ProcessingDocument_workspaceId_fileHash_idx" ON "ProcessingDocument"("workspaceId", "fileHash");

-- CreateIndex
CREATE INDEX "ProcessingDocument_workspaceId_duplicateOfId_idx" ON "ProcessingDocument"("workspaceId", "duplicateOfId");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessingDocument_workspaceId_id_key" ON "ProcessingDocument"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessingDocument_workspaceId_documentId_key" ON "ProcessingDocument"("workspaceId", "documentId");

-- CreateIndex
CREATE INDEX "DocumentPage_workspaceId_idx" ON "DocumentPage"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentPage_workspaceId_processingDocumentId_idx" ON "DocumentPage"("workspaceId", "processingDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentPage_workspaceId_id_key" ON "DocumentPage"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentPage_processingDocumentId_pageNumber_key" ON "DocumentPage"("processingDocumentId", "pageNumber");

-- CreateIndex
CREATE INDEX "DocumentTag_workspaceId_idx" ON "DocumentTag"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentTag_workspaceId_companyId_idx" ON "DocumentTag"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "DocumentTag_workspaceId_deletedAt_idx" ON "DocumentTag"("workspaceId", "deletedAt");

-- CreateIndex
CREATE INDEX "DocumentTag_workspaceId_companyId_lastUsedAt_idx" ON "DocumentTag"("workspaceId", "companyId", "lastUsedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTag_workspaceId_companyId_name_deletedAt_key" ON "DocumentTag"("workspaceId", "companyId", "name", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTag_workspaceId_id_key" ON "DocumentTag"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ProcessingDocumentTag_workspaceId_idx" ON "ProcessingDocumentTag"("workspaceId");

-- CreateIndex
CREATE INDEX "ProcessingDocumentTag_workspaceId_tagId_idx" ON "ProcessingDocumentTag"("workspaceId", "tagId");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessingDocumentTag_workspaceId_id_key" ON "ProcessingDocumentTag"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessingDocumentTag_processingDocumentId_tagId_key" ON "ProcessingDocumentTag"("processingDocumentId", "tagId");

-- CreateIndex
CREATE INDEX "DocumentLink_workspaceId_idx" ON "DocumentLink"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentLink_workspaceId_sourceDocumentId_idx" ON "DocumentLink"("workspaceId", "sourceDocumentId");

-- CreateIndex
CREATE INDEX "DocumentLink_workspaceId_targetDocumentId_idx" ON "DocumentLink"("workspaceId", "targetDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentLink_workspaceId_id_key" ON "DocumentLink"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentLink_sourceDocumentId_targetDocumentId_linkType_key" ON "DocumentLink"("sourceDocumentId", "targetDocumentId", "linkType");

-- CreateIndex
CREATE INDEX "DocumentContactLink_workspaceId_idx" ON "DocumentContactLink"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentContactLink_workspaceId_contactId_idx" ON "DocumentContactLink"("workspaceId", "contactId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentContactLink_workspaceId_id_key" ON "DocumentContactLink"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentContactLink_workspaceId_documentId_contactId_key" ON "DocumentContactLink"("workspaceId", "documentId", "contactId");

-- CreateIndex
CREATE INDEX "DuplicateDecision_workspaceId_idx" ON "DuplicateDecision"("workspaceId");

-- CreateIndex
CREATE INDEX "DuplicateDecision_workspaceId_processingDocumentId_idx" ON "DuplicateDecision"("workspaceId", "processingDocumentId");

-- CreateIndex
CREATE INDEX "DuplicateDecision_workspaceId_suspectedOfId_idx" ON "DuplicateDecision"("workspaceId", "suspectedOfId");

-- CreateIndex
CREATE UNIQUE INDEX "DuplicateDecision_workspaceId_id_key" ON "DuplicateDecision"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentStateEvent_workspaceId_idx" ON "DocumentStateEvent"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentStateEvent_workspaceId_companyId_createdAt_idx" ON "DocumentStateEvent"("workspaceId", "companyId", "createdAt");

-- CreateIndex
CREATE INDEX "DocumentStateEvent_workspaceId_processingDocumentId_created_idx" ON "DocumentStateEvent"("workspaceId", "processingDocumentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentStateEvent_workspaceId_id_key" ON "DocumentStateEvent"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentDerivedFile_workspaceId_idx" ON "DocumentDerivedFile"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentDerivedFile_workspaceId_processingDocumentId_kind_idx" ON "DocumentDerivedFile"("workspaceId", "processingDocumentId", "kind");

-- CreateIndex
CREATE INDEX "DocumentDerivedFile_workspaceId_companyId_createdAt_idx" ON "DocumentDerivedFile"("workspaceId", "companyId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentDerivedFile_workspaceId_id_key" ON "DocumentDerivedFile"("workspaceId", "id");

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_workspaceId_templateId_fkey" FOREIGN KEY ("workspaceId", "templateId") REFERENCES "DocumentTemplate"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_finalizedById_fkey" FOREIGN KEY ("finalizedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_workspaceId_docxFileId_fkey" FOREIGN KEY ("workspaceId", "docxFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_workspaceId_pdfFileId_fkey" FOREIGN KEY ("workspaceId", "pdfFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentSection" ADD CONSTRAINT "DocumentSection_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentSection" ADD CONSTRAINT "DocumentSection_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentGenerationBatch" ADD CONSTRAINT "DocumentGenerationBatch_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentGenerationBatch" ADD CONSTRAINT "DocumentGenerationBatch_workspaceId_primaryCompanyId_fkey" FOREIGN KEY ("workspaceId", "primaryCompanyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentGenerationBatch" ADD CONSTRAINT "DocumentGenerationBatch_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentGenerationBatchItem" ADD CONSTRAINT "DocumentGenerationBatchItem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentGenerationBatchItem" ADD CONSTRAINT "DocumentGenerationBatchItem_workspaceId_batchId_fkey" FOREIGN KEY ("workspaceId", "batchId") REFERENCES "DocumentGenerationBatch"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentGenerationBatchItem" ADD CONSTRAINT "DocumentGenerationBatchItem_workspaceId_templateId_fkey" FOREIGN KEY ("workspaceId", "templateId") REFERENCES "DocumentTemplate"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentGenerationBatchItem" ADD CONSTRAINT "DocumentGenerationBatchItem_workspaceId_generatedDocumentI_fkey" FOREIGN KEY ("workspaceId", "generatedDocumentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentComment" ADD CONSTRAINT "DocumentComment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentComment" ADD CONSTRAINT "DocumentComment_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentComment" ADD CONSTRAINT "DocumentComment_workspaceId_parentId_fkey" FOREIGN KEY ("workspaceId", "parentId") REFERENCES "DocumentComment"("workspaceId", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentComment" ADD CONSTRAINT "DocumentComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentComment" ADD CONSTRAINT "DocumentComment_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentComment" ADD CONSTRAINT "DocumentComment_hiddenById_fkey" FOREIGN KEY ("hiddenById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentDraft" ADD CONSTRAINT "DocumentDraft_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentDraft" ADD CONSTRAINT "DocumentDraft_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentDraft" ADD CONSTRAINT "DocumentDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientRequest" ADD CONSTRAINT "ClientRequest_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientRequest" ADD CONSTRAINT "ClientRequest_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientRequest" ADD CONSTRAINT "ClientRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientRequest" ADD CONSTRAINT "ClientRequest_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRequestRecipient" ADD CONSTRAINT "DocumentRequestRecipient_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRequestRecipient" ADD CONSTRAINT "DocumentRequestRecipient_workspaceId_requestId_fkey" FOREIGN KEY ("workspaceId", "requestId") REFERENCES "ClientRequest"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRequestRecipient" ADD CONSTRAINT "DocumentRequestRecipient_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRequestItem" ADD CONSTRAINT "DocumentRequestItem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRequestItem" ADD CONSTRAINT "DocumentRequestItem_workspaceId_requestId_fkey" FOREIGN KEY ("workspaceId", "requestId") REFERENCES "ClientRequest"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRequestItem" ADD CONSTRAINT "DocumentRequestItem_workspaceId_fulfilledDocumentId_fkey" FOREIGN KEY ("workspaceId", "fulfilledDocumentId") REFERENCES "Document"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplate" ADD CONSTRAINT "DocumentTemplate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplate" ADD CONSTRAINT "DocumentTemplate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartial" ADD CONSTRAINT "TemplatePartial_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartial" ADD CONSTRAINT "TemplatePartial_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceLetterhead" ADD CONSTRAINT "WorkspaceLetterhead_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceLetterhead" ADD CONSTRAINT "WorkspaceLetterhead_workspaceId_headerImageFileId_fkey" FOREIGN KEY ("workspaceId", "headerImageFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceLetterhead" ADD CONSTRAINT "WorkspaceLetterhead_workspaceId_footerImageFileId_fkey" FOREIGN KEY ("workspaceId", "footerImageFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceLetterhead" ADD CONSTRAINT "WorkspaceLetterhead_workspaceId_logoFileId_fkey" FOREIGN KEY ("workspaceId", "logoFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplatePreset" ADD CONSTRAINT "DocumentTemplatePreset_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplatePreset" ADD CONSTRAINT "DocumentTemplatePreset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplatePreset" ADD CONSTRAINT "DocumentTemplatePreset_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplatePresetItem" ADD CONSTRAINT "DocumentTemplatePresetItem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplatePresetItem" ADD CONSTRAINT "DocumentTemplatePresetItem_workspaceId_presetId_fkey" FOREIGN KEY ("workspaceId", "presetId") REFERENCES "DocumentTemplatePreset"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplatePresetItem" ADD CONSTRAINT "DocumentTemplatePresetItem_workspaceId_templateId_fkey" FOREIGN KEY ("workspaceId", "templateId") REFERENCES "DocumentTemplate"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_workspaceId_fileId_fkey" FOREIGN KEY ("workspaceId", "fileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_deletedById_fkey" FOREIGN KEY ("deletedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_workspaceId_previousVersionId_fkey" FOREIGN KEY ("workspaceId", "previousVersionId") REFERENCES "Document"("workspaceId", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingDocument" ADD CONSTRAINT "ProcessingDocument_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingDocument" ADD CONSTRAINT "ProcessingDocument_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "Document"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPage" ADD CONSTRAINT "DocumentPage_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPage" ADD CONSTRAINT "DocumentPage_workspaceId_processingDocumentId_fkey" FOREIGN KEY ("workspaceId", "processingDocumentId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPage" ADD CONSTRAINT "DocumentPage_workspaceId_imageFileId_fkey" FOREIGN KEY ("workspaceId", "imageFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTag" ADD CONSTRAINT "DocumentTag_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTag" ADD CONSTRAINT "DocumentTag_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTag" ADD CONSTRAINT "DocumentTag_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingDocumentTag" ADD CONSTRAINT "ProcessingDocumentTag_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingDocumentTag" ADD CONSTRAINT "ProcessingDocumentTag_workspaceId_processingDocumentId_fkey" FOREIGN KEY ("workspaceId", "processingDocumentId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingDocumentTag" ADD CONSTRAINT "ProcessingDocumentTag_workspaceId_tagId_fkey" FOREIGN KEY ("workspaceId", "tagId") REFERENCES "DocumentTag"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingDocumentTag" ADD CONSTRAINT "ProcessingDocumentTag_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentLink" ADD CONSTRAINT "DocumentLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentLink" ADD CONSTRAINT "DocumentLink_workspaceId_sourceDocumentId_fkey" FOREIGN KEY ("workspaceId", "sourceDocumentId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentLink" ADD CONSTRAINT "DocumentLink_workspaceId_targetDocumentId_fkey" FOREIGN KEY ("workspaceId", "targetDocumentId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentLink" ADD CONSTRAINT "DocumentLink_linkedById_fkey" FOREIGN KEY ("linkedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentContactLink" ADD CONSTRAINT "DocumentContactLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentContactLink" ADD CONSTRAINT "DocumentContactLink_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "Document"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentContactLink" ADD CONSTRAINT "DocumentContactLink_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentContactLink" ADD CONSTRAINT "DocumentContactLink_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateDecision" ADD CONSTRAINT "DuplicateDecision_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateDecision" ADD CONSTRAINT "DuplicateDecision_workspaceId_processingDocumentId_fkey" FOREIGN KEY ("workspaceId", "processingDocumentId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateDecision" ADD CONSTRAINT "DuplicateDecision_workspaceId_suspectedOfId_fkey" FOREIGN KEY ("workspaceId", "suspectedOfId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateDecision" ADD CONSTRAINT "DuplicateDecision_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentStateEvent" ADD CONSTRAINT "DocumentStateEvent_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentStateEvent" ADD CONSTRAINT "DocumentStateEvent_workspaceId_processingDocumentId_fkey" FOREIGN KEY ("workspaceId", "processingDocumentId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentStateEvent" ADD CONSTRAINT "DocumentStateEvent_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentStateEvent" ADD CONSTRAINT "DocumentStateEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentDerivedFile" ADD CONSTRAINT "DocumentDerivedFile_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentDerivedFile" ADD CONSTRAINT "DocumentDerivedFile_workspaceId_processingDocumentId_fkey" FOREIGN KEY ("workspaceId", "processingDocumentId") REFERENCES "ProcessingDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentDerivedFile" ADD CONSTRAINT "DocumentDerivedFile_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentDerivedFile" ADD CONSTRAINT "DocumentDerivedFile_workspaceId_fileId_fkey" FOREIGN KEY ("workspaceId", "fileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

