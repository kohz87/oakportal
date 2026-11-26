-- CreateEnum
CREATE TYPE "FormStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "FormFieldType" AS ENUM ('SHORT_TEXT', 'LONG_TEXT', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'DROPDOWN', 'FILE_UPLOAD', 'SIGNATURE', 'PARAGRAPH', 'HTML', 'PAGE_BREAK', 'HIDDEN', 'COMPANY_NAME_CHECK');

-- CreateEnum
CREATE TYPE "FormSubmissionStatus" AS ENUM ('COMPLETED', 'PARTIAL', 'SPAM');

-- CreateEnum
CREATE TYPE "DocumentExtractionStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED');

-- CreateEnum
CREATE TYPE "ProposalFieldDecision" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "IntakeSourceKind" AS ENUM ('FORM', 'BIZFILE', 'DOCUMENT', 'EMAIL', 'AGENT');

-- AlterTable
ALTER TABLE "Proposal" ADD COLUMN     "companyId" TEXT,
ADD COLUMN     "contactId" TEXT,
ADD COLUMN     "sourceKind" "IntakeSourceKind",
ADD COLUMN     "sourceRef" TEXT,
ADD COLUMN     "title" TEXT;

-- CreateTable
CREATE TABLE "Form" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "slug" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "status" "FormStatus" NOT NULL DEFAULT 'DRAFT',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "settings" JSONB,
    "viewsCount" INTEGER NOT NULL DEFAULT 0,
    "submissionsCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Form_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormField" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "optionPresetId" TEXT,
    "type" "FormFieldType" NOT NULL,
    "label" TEXT,
    "key" TEXT NOT NULL,
    "placeholder" TEXT,
    "subtext" TEXT,
    "helpText" TEXT,
    "inputType" TEXT,
    "options" JSONB,
    "validation" JSONB,
    "condition" JSONB,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "hideLabel" BOOLEAN NOT NULL DEFAULT false,
    "isReadOnly" BOOLEAN NOT NULL DEFAULT false,
    "layoutWidth" INTEGER NOT NULL DEFAULT 100,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormOptionPreset" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedKey" TEXT NOT NULL,
    "builtInKey" TEXT,
    "isProtected" BOOLEAN NOT NULL DEFAULT false,
    "allowCsvReplace" BOOLEAN NOT NULL DEFAULT true,
    "options" JSONB NOT NULL,
    "optionCount" INTEGER NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormOptionPreset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormSubmission" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "companyId" TEXT,
    "status" "FormSubmissionStatus" NOT NULL DEFAULT 'COMPLETED',
    "respondentName" TEXT,
    "respondentEmail" TEXT,
    "answers" JSONB NOT NULL,
    "metadata" JSONB,
    "aiReviewStatus" TEXT,
    "hasUnresolvedAiWarning" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FormSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormDraft" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "companyId" TEXT,
    "respondentName" TEXT,
    "respondentEmail" TEXT,
    "draftTokenHash" TEXT NOT NULL,
    "draftTokenEncrypted" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "metadata" JSONB,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastSavedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormUpload" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "draftId" TEXT,
    "submissionId" TEXT,
    "fieldKey" TEXT,
    "fileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FormUpload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormUrlHealth" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "fieldKey" TEXT NOT NULL,
    "checkedUrl" TEXT NOT NULL,
    "urlFingerprint" TEXT NOT NULL,
    "classification" TEXT NOT NULL,
    "lastHttpStatus" INTEGER,
    "lastErrorCode" TEXT,
    "lastErrorMessage" TEXT,
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "lastCheckedAt" TIMESTAMP(3) NOT NULL,
    "lastSucceededAt" TIMESTAMP(3),
    "warningActivatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormUrlHealth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactFormLink" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "submissionId" TEXT,
    "tokenHash" TEXT NOT NULL,
    "tokenEncrypted" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "personRowIndex" INTEGER,
    "personFingerprint" VARCHAR(64),
    "linkedById" TEXT NOT NULL,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unlinkedAt" TIMESTAMP(3),
    "unlinkedById" TEXT,

    CONSTRAINT "ContactFormLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentExtraction" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" "DocumentExtractionStatus" NOT NULL DEFAULT 'PENDING',
    "extractedFields" JSONB,
    "confidence" DOUBLE PRECISION,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "DocumentExtraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProposalField" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "fieldKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "currentValue" JSONB,
    "incomingValue" JSONB NOT NULL,
    "decision" "ProposalFieldDecision" NOT NULL DEFAULT 'PENDING',
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "ProposalField_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Form_publicId_key" ON "Form"("publicId");

-- CreateIndex
CREATE INDEX "Form_workspaceId_idx" ON "Form"("workspaceId");

-- CreateIndex
CREATE INDEX "Form_workspaceId_status_deletedAt_idx" ON "Form"("workspaceId", "status", "deletedAt");

-- CreateIndex
CREATE INDEX "Form_workspaceId_createdAt_idx" ON "Form"("workspaceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Form_workspaceId_slug_key" ON "Form"("workspaceId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Form_workspaceId_id_key" ON "Form"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "FormField_workspaceId_idx" ON "FormField"("workspaceId");

-- CreateIndex
CREATE INDEX "FormField_formId_position_idx" ON "FormField"("formId", "position");

-- CreateIndex
CREATE INDEX "FormField_workspaceId_optionPresetId_idx" ON "FormField"("workspaceId", "optionPresetId");

-- CreateIndex
CREATE UNIQUE INDEX "FormField_formId_key_key" ON "FormField"("formId", "key");

-- CreateIndex
CREATE INDEX "FormOptionPreset_workspaceId_idx" ON "FormOptionPreset"("workspaceId");

-- CreateIndex
CREATE INDEX "FormOptionPreset_workspaceId_updatedAt_idx" ON "FormOptionPreset"("workspaceId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FormOptionPreset_workspaceId_id_key" ON "FormOptionPreset"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FormOptionPreset_workspaceId_normalizedKey_key" ON "FormOptionPreset"("workspaceId", "normalizedKey");

-- CreateIndex
CREATE UNIQUE INDEX "FormOptionPreset_workspaceId_builtInKey_key" ON "FormOptionPreset"("workspaceId", "builtInKey");

-- CreateIndex
CREATE INDEX "FormSubmission_workspaceId_idx" ON "FormSubmission"("workspaceId");

-- CreateIndex
CREATE INDEX "FormSubmission_workspaceId_formId_submittedAt_idx" ON "FormSubmission"("workspaceId", "formId", "submittedAt");

-- CreateIndex
CREATE INDEX "FormSubmission_workspaceId_submittedAt_idx" ON "FormSubmission"("workspaceId", "submittedAt");

-- CreateIndex
CREATE INDEX "FormSubmission_workspaceId_companyId_idx" ON "FormSubmission"("workspaceId", "companyId");

-- CreateIndex
CREATE INDEX "FormSubmission_workspaceId_hasUnresolvedAiWarning_idx" ON "FormSubmission"("workspaceId", "hasUnresolvedAiWarning");

-- CreateIndex
CREATE INDEX "FormSubmission_workspaceId_aiReviewStatus_idx" ON "FormSubmission"("workspaceId", "aiReviewStatus");

-- CreateIndex
CREATE UNIQUE INDEX "FormSubmission_workspaceId_id_key" ON "FormSubmission"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FormDraft_draftTokenHash_key" ON "FormDraft"("draftTokenHash");

-- CreateIndex
CREATE INDEX "FormDraft_workspaceId_idx" ON "FormDraft"("workspaceId");

-- CreateIndex
CREATE INDEX "FormDraft_workspaceId_formId_expiresAt_idx" ON "FormDraft"("workspaceId", "formId", "expiresAt");

-- CreateIndex
CREATE INDEX "FormDraft_workspaceId_expiresAt_idx" ON "FormDraft"("workspaceId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "FormDraft_workspaceId_id_key" ON "FormDraft"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "FormUpload_workspaceId_idx" ON "FormUpload"("workspaceId");

-- CreateIndex
CREATE INDEX "FormUpload_workspaceId_formId_createdAt_idx" ON "FormUpload"("workspaceId", "formId", "createdAt");

-- CreateIndex
CREATE INDEX "FormUpload_workspaceId_draftId_idx" ON "FormUpload"("workspaceId", "draftId");

-- CreateIndex
CREATE INDEX "FormUpload_workspaceId_submissionId_idx" ON "FormUpload"("workspaceId", "submissionId");

-- CreateIndex
CREATE UNIQUE INDEX "FormUpload_workspaceId_fileId_key" ON "FormUpload"("workspaceId", "fileId");

-- CreateIndex
CREATE INDEX "FormUrlHealth_workspaceId_idx" ON "FormUrlHealth"("workspaceId");

-- CreateIndex
CREATE INDEX "FormUrlHealth_workspaceId_warningActivatedAt_idx" ON "FormUrlHealth"("workspaceId", "warningActivatedAt");

-- CreateIndex
CREATE INDEX "FormUrlHealth_workspaceId_lastCheckedAt_idx" ON "FormUrlHealth"("workspaceId", "lastCheckedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FormUrlHealth_workspaceId_formId_fieldKey_key" ON "FormUrlHealth"("workspaceId", "formId", "fieldKey");

-- CreateIndex
CREATE UNIQUE INDEX "ContactFormLink_tokenHash_key" ON "ContactFormLink"("tokenHash");

-- CreateIndex
CREATE INDEX "ContactFormLink_workspaceId_idx" ON "ContactFormLink"("workspaceId");

-- CreateIndex
CREATE INDEX "ContactFormLink_workspaceId_contactId_unlinkedAt_idx" ON "ContactFormLink"("workspaceId", "contactId", "unlinkedAt");

-- CreateIndex
CREATE INDEX "ContactFormLink_workspaceId_formId_idx" ON "ContactFormLink"("workspaceId", "formId");

-- CreateIndex
CREATE INDEX "ContactFormLink_workspaceId_submissionId_idx" ON "ContactFormLink"("workspaceId", "submissionId");

-- CreateIndex
CREATE UNIQUE INDEX "ContactFormLink_workspaceId_id_key" ON "ContactFormLink"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "DocumentExtraction_workspaceId_idx" ON "DocumentExtraction"("workspaceId");

-- CreateIndex
CREATE INDEX "DocumentExtraction_workspaceId_documentId_createdAt_idx" ON "DocumentExtraction"("workspaceId", "documentId", "createdAt");

-- CreateIndex
CREATE INDEX "DocumentExtraction_workspaceId_status_idx" ON "DocumentExtraction"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentExtraction_workspaceId_id_key" ON "DocumentExtraction"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "ProposalField_workspaceId_idx" ON "ProposalField"("workspaceId");

-- CreateIndex
CREATE INDEX "ProposalField_workspaceId_proposalId_decision_idx" ON "ProposalField"("workspaceId", "proposalId", "decision");

-- CreateIndex
CREATE UNIQUE INDEX "ProposalField_workspaceId_id_key" ON "ProposalField"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProposalField_proposalId_fieldKey_key" ON "ProposalField"("proposalId", "fieldKey");

-- CreateIndex
CREATE UNIQUE INDEX "Proposal_workspaceId_id_key" ON "Proposal"("workspaceId", "id");

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Form" ADD CONSTRAINT "Form_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Form" ADD CONSTRAINT "Form_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Form" ADD CONSTRAINT "Form_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormField" ADD CONSTRAINT "FormField_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormField" ADD CONSTRAINT "FormField_workspaceId_formId_fkey" FOREIGN KEY ("workspaceId", "formId") REFERENCES "Form"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormField" ADD CONSTRAINT "FormField_workspaceId_optionPresetId_fkey" FOREIGN KEY ("workspaceId", "optionPresetId") REFERENCES "FormOptionPreset"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormOptionPreset" ADD CONSTRAINT "FormOptionPreset_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormOptionPreset" ADD CONSTRAINT "FormOptionPreset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormOptionPreset" ADD CONSTRAINT "FormOptionPreset_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormSubmission" ADD CONSTRAINT "FormSubmission_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormSubmission" ADD CONSTRAINT "FormSubmission_workspaceId_formId_fkey" FOREIGN KEY ("workspaceId", "formId") REFERENCES "Form"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormSubmission" ADD CONSTRAINT "FormSubmission_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormDraft" ADD CONSTRAINT "FormDraft_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormDraft" ADD CONSTRAINT "FormDraft_workspaceId_formId_fkey" FOREIGN KEY ("workspaceId", "formId") REFERENCES "Form"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormDraft" ADD CONSTRAINT "FormDraft_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUpload" ADD CONSTRAINT "FormUpload_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUpload" ADD CONSTRAINT "FormUpload_workspaceId_formId_fkey" FOREIGN KEY ("workspaceId", "formId") REFERENCES "Form"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUpload" ADD CONSTRAINT "FormUpload_workspaceId_draftId_fkey" FOREIGN KEY ("workspaceId", "draftId") REFERENCES "FormDraft"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUpload" ADD CONSTRAINT "FormUpload_workspaceId_submissionId_fkey" FOREIGN KEY ("workspaceId", "submissionId") REFERENCES "FormSubmission"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUpload" ADD CONSTRAINT "FormUpload_workspaceId_fileId_fkey" FOREIGN KEY ("workspaceId", "fileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUrlHealth" ADD CONSTRAINT "FormUrlHealth_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUrlHealth" ADD CONSTRAINT "FormUrlHealth_workspaceId_formId_fkey" FOREIGN KEY ("workspaceId", "formId") REFERENCES "Form"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactFormLink" ADD CONSTRAINT "ContactFormLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactFormLink" ADD CONSTRAINT "ContactFormLink_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactFormLink" ADD CONSTRAINT "ContactFormLink_workspaceId_formId_fkey" FOREIGN KEY ("workspaceId", "formId") REFERENCES "Form"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactFormLink" ADD CONSTRAINT "ContactFormLink_workspaceId_submissionId_fkey" FOREIGN KEY ("workspaceId", "submissionId") REFERENCES "FormSubmission"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactFormLink" ADD CONSTRAINT "ContactFormLink_linkedById_fkey" FOREIGN KEY ("linkedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactFormLink" ADD CONSTRAINT "ContactFormLink_unlinkedById_fkey" FOREIGN KEY ("unlinkedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentExtraction" ADD CONSTRAINT "DocumentExtraction_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentExtraction" ADD CONSTRAINT "DocumentExtraction_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "Document"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProposalField" ADD CONSTRAINT "ProposalField_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProposalField" ADD CONSTRAINT "ProposalField_workspaceId_proposalId_fkey" FOREIGN KEY ("workspaceId", "proposalId") REFERENCES "Proposal"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

