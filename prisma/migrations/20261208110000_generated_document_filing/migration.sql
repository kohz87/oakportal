-- The SharePoint filing queue now also holds finalised generated documents: the envelope fields become optional and a generated-document source is added.
-- AlterTable
ALTER TABLE "EsigningSharePointFiling" ADD COLUMN     "generatedDocumentId" TEXT,
ADD COLUMN     "generatedRevision" INTEGER,
ADD COLUMN     "sourceStoredFileId" TEXT,
ALTER COLUMN "envelopeId" DROP NOT NULL,
ALTER COLUMN "envelopeDocumentId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "EsigningSharePointFiling_workspaceId_generatedDocumentId_ge_key" ON "EsigningSharePointFiling"("workspaceId", "generatedDocumentId", "generatedRevision");

-- AddForeignKey
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_workspaceId_generatedDocumentId_fkey" FOREIGN KEY ("workspaceId", "generatedDocumentId") REFERENCES "GeneratedDocument"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A filing has exactly one source: a signed copy of an envelope document, or a finalised generated document. A generated-document filing always
-- names its revision and PDF (a null revision would slip past the unique index).
ALTER TABLE "EsigningSharePointFiling" ADD CONSTRAINT "EsigningSharePointFiling_one_source_check" CHECK (("envelopeDocumentId" IS NOT NULL) <> ("generatedDocumentId" IS NOT NULL) AND ("generatedDocumentId" IS NULL OR ("generatedRevision" IS NOT NULL AND "sourceStoredFileId" IS NOT NULL)));
