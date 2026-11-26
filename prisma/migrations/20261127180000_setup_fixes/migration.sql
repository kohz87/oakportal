-- Data only. Signed e-sign copies and seeded files were filed as documents without a processing record; give each one.
INSERT INTO "ProcessingDocument" ("id", "workspaceId", "documentId", "fileHash", "pipelineStatus", "uploadSource", "updatedAt")
SELECT gen_random_uuid()::text, d."workspaceId", d."id", f."sha256", 'EXTRACTION_DONE', 'API', CURRENT_TIMESTAMP
FROM "Document" d
LEFT JOIN "StoredFile" f ON f."id" = d."fileId"
WHERE NOT EXISTS (
  SELECT 1 FROM "ProcessingDocument" p WHERE p."workspaceId" = d."workspaceId" AND p."documentId" = d."id"
);
