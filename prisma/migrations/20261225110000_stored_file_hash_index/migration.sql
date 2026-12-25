-- Signing looks a document's PDF up by its fingerprint. Without this index every look read all stored files of the workspace. No row is changed.
CREATE INDEX "StoredFile_workspaceId_sha256_idx" ON "StoredFile"("workspaceId", "sha256");
