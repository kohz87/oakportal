-- Query indexes (code audit M4): additive, CREATE INDEX IF NOT EXISTS only, no row changes.
CREATE INDEX IF NOT EXISTS "Proposal_workspaceId_companyId_idx" ON "Proposal"("workspaceId", "companyId");
CREATE INDEX IF NOT EXISTS "EsigningEmailDelivery_workspaceId_recipientId_idx" ON "EsigningEmailDelivery"("workspaceId", "recipientId");
CREATE INDEX IF NOT EXISTS "EsigningIssuedArtifact_workspaceId_documentId_idx" ON "EsigningIssuedArtifact"("workspaceId", "documentId");
CREATE INDEX IF NOT EXISTS "FormDraft_workspaceId_companyId_idx" ON "FormDraft"("workspaceId", "companyId");
CREATE INDEX IF NOT EXISTS "AuditLog_workspaceId_proposalId_idx" ON "AuditLog"("workspaceId", "proposalId");
CREATE INDEX IF NOT EXISTS "EsigningSharePointFiling_workspaceId_companyId_idx" ON "EsigningSharePointFiling"("workspaceId", "companyId");
CREATE INDEX IF NOT EXISTS "EsigningSharePointFiling_workspaceId_templateId_idx" ON "EsigningSharePointFiling"("workspaceId", "templateId");
