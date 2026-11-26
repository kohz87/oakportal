-- AlterEnum
ALTER TYPE "DocumentGenerationBatchStatus" ADD VALUE 'FAILED';

-- AlterEnum
ALTER TYPE "ProposalStatus" ADD VALUE 'APPLIED';
ALTER TYPE "ProposalStatus" ADD VALUE 'PARTIAL';

-- DropIndex
DROP INDEX "DocumentTag_workspaceId_companyId_name_deletedAt_key";

-- CreateIndex
CREATE UNIQUE INDEX "EsigningIssuedArtifact_envelopeId_kind_version_documentId_key" ON "EsigningIssuedArtifact"("envelopeId", "kind", "version", "documentId");

-- Hand-written: live tag names are unique per company, and per workspace when the tag has no company.
-- (The dropped plain unique index treated every NULL companyId as distinct.)
CREATE UNIQUE INDEX "DocumentTag_company_name_live_key" ON "DocumentTag"("workspaceId", "companyId", "name") WHERE "companyId" IS NOT NULL AND "deletedAt" IS NULL;
CREATE UNIQUE INDEX "DocumentTag_workspace_name_live_key" ON "DocumentTag"("workspaceId", "name") WHERE "companyId" IS NULL AND "deletedAt" IS NULL;

-- Hand-written: trigram index so the vault's case-insensitive "contains" search on page text (ILIKE) is indexed.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "DocumentPage_text_trgm_idx" ON "DocumentPage" USING gin ("text" gin_trgm_ops);
