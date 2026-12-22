-- Documents and templates: versions of templates, standard clauses and generated documents, the directors' fees of a company, and the
-- columns a live document needs. Additive only: new tables and nullable columns, no row is changed. An empty column means "as before".

-- AlterTable
ALTER TABLE "GeneratedDocument" ADD COLUMN     "liveState" JSONB,
ADD COLUMN     "pageSize" "DocumentPageSize",
ADD COLUMN     "signAnchors" JSONB,
ADD COLUMN     "templateNameNote" VARCHAR(200);

-- AlterTable
ALTER TABLE "EsigningDocumentFieldDefinition" ADD COLUMN     "anchorKey" VARCHAR(300);

-- CreateTable
CREATE TABLE "CompanyDirectorFee" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "financialYearEnd" DATE NOT NULL,
    "amountCents" BIGINT NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyDirectorFee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentTemplateVersion" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "category" "DocumentTemplateCategory" NOT NULL,
    "compositionType" "DocumentTemplateCompositionType" NOT NULL,
    "pageSize" "DocumentPageSize" NOT NULL,
    "content" TEXT NOT NULL,
    "contentJson" JSONB,
    "placeholders" JSONB NOT NULL DEFAULT '[]',
    "sharePointRelativeFolderPath" TEXT,
    "resolutionPreset" JSONB,
    "clauseVersions" JSONB NOT NULL DEFAULT '[]',
    "reason" VARCHAR(40) NOT NULL,
    "details" JSONB,
    "restoredFrom" INTEGER,
    "savedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentTemplateVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplatePartialVersion" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "partialId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "displayName" VARCHAR(200),
    "header" VARCHAR(200),
    "description" TEXT,
    "category" "TemplatePartialCategory" NOT NULL,
    "content" TEXT NOT NULL,
    "contentJson" JSONB,
    "placeholders" JSONB NOT NULL DEFAULT '[]',
    "clauseVersions" JSONB NOT NULL DEFAULT '[]',
    "reason" VARCHAR(40) NOT NULL,
    "restoredFrom" INTEGER,
    "savedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TemplatePartialVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedDocumentVersion" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL,
    "reason" VARCHAR(40) NOT NULL,
    "content" TEXT,
    "contentJson" JSONB,
    "liveState" JSONB,
    "docxFileId" TEXT,
    "pdfFileId" TEXT,
    "summary" JSONB NOT NULL DEFAULT '{}',
    "restoredFrom" INTEGER,
    "savedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeneratedDocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CompanyDirectorFee_workspaceId_idx" ON "CompanyDirectorFee"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyDirectorFee_workspaceId_id_key" ON "CompanyDirectorFee"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyDirectorFee_workspaceId_companyId_financialYearEnd_key" ON "CompanyDirectorFee"("workspaceId", "companyId", "financialYearEnd");

-- CreateIndex
CREATE INDEX "DocumentTemplateVersion_workspaceId_idx" ON "DocumentTemplateVersion"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplateVersion_workspaceId_id_key" ON "DocumentTemplateVersion"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplateVersion_workspaceId_templateId_version_key" ON "DocumentTemplateVersion"("workspaceId", "templateId", "version");

-- CreateIndex
CREATE INDEX "TemplatePartialVersion_workspaceId_idx" ON "TemplatePartialVersion"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "TemplatePartialVersion_workspaceId_id_key" ON "TemplatePartialVersion"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TemplatePartialVersion_workspaceId_partialId_version_key" ON "TemplatePartialVersion"("workspaceId", "partialId", "version");

-- CreateIndex
CREATE INDEX "GeneratedDocumentVersion_workspaceId_idx" ON "GeneratedDocumentVersion"("workspaceId");

-- CreateIndex
CREATE INDEX "GeneratedDocumentVersion_workspaceId_docxFileId_idx" ON "GeneratedDocumentVersion"("workspaceId", "docxFileId");

-- CreateIndex
CREATE INDEX "GeneratedDocumentVersion_workspaceId_pdfFileId_idx" ON "GeneratedDocumentVersion"("workspaceId", "pdfFileId");

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedDocumentVersion_workspaceId_id_key" ON "GeneratedDocumentVersion"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedDocumentVersion_workspaceId_documentId_number_key" ON "GeneratedDocumentVersion"("workspaceId", "documentId", "number");

-- AddForeignKey
ALTER TABLE "CompanyDirectorFee" ADD CONSTRAINT "CompanyDirectorFee_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDirectorFee" ADD CONSTRAINT "CompanyDirectorFee_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDirectorFee" ADD CONSTRAINT "CompanyDirectorFee_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplateVersion" ADD CONSTRAINT "DocumentTemplateVersion_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplateVersion" ADD CONSTRAINT "DocumentTemplateVersion_workspaceId_templateId_fkey" FOREIGN KEY ("workspaceId", "templateId") REFERENCES "DocumentTemplate"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentTemplateVersion" ADD CONSTRAINT "DocumentTemplateVersion_savedById_fkey" FOREIGN KEY ("savedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartialVersion" ADD CONSTRAINT "TemplatePartialVersion_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartialVersion" ADD CONSTRAINT "TemplatePartialVersion_workspaceId_partialId_fkey" FOREIGN KEY ("workspaceId", "partialId") REFERENCES "TemplatePartial"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartialVersion" ADD CONSTRAINT "TemplatePartialVersion_savedById_fkey" FOREIGN KEY ("savedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocumentVersion" ADD CONSTRAINT "GeneratedDocumentVersion_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocumentVersion" ADD CONSTRAINT "GeneratedDocumentVersion_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocumentVersion" ADD CONSTRAINT "GeneratedDocumentVersion_workspaceId_docxFileId_fkey" FOREIGN KEY ("workspaceId", "docxFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocumentVersion" ADD CONSTRAINT "GeneratedDocumentVersion_workspaceId_pdfFileId_fkey" FOREIGN KEY ("workspaceId", "pdfFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocumentVersion" ADD CONSTRAINT "GeneratedDocumentVersion_savedById_fkey" FOREIGN KEY ("savedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

