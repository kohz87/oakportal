-- The envelope created by "send for signing" is the only one allowed to activate the agreement.
ALTER TABLE "ServiceAgreement" ADD COLUMN     "signingEnvelopeId" TEXT;

-- CreateIndex
CREATE INDEX "ServiceAgreement_workspaceId_signingEnvelopeId_idx" ON "ServiceAgreement"("workspaceId", "signingEnvelopeId");

-- Backfill: a draft agreement whose letter sits in exactly one sent or in-progress envelope keeps that envelope.
-- Any other draft must be voided and sent again.
UPDATE "ServiceAgreement" sa
SET "signingEnvelopeId" = only_env."envelopeId"
FROM (
  SELECT d."workspaceId", d."generatedDocumentId", MIN(d."envelopeId") AS "envelopeId"
  FROM "EsigningEnvelopeDocument" d
  JOIN "EsigningEnvelope" e ON e."workspaceId" = d."workspaceId" AND e."id" = d."envelopeId"
  WHERE d."generatedDocumentId" IS NOT NULL
    AND e."deletedAt" IS NULL
    AND e."status" IN ('SENT', 'IN_PROGRESS')
  GROUP BY d."workspaceId", d."generatedDocumentId"
  HAVING COUNT(DISTINCT d."envelopeId") = 1
) only_env
WHERE sa."workspaceId" = only_env."workspaceId"
  AND sa."generatedDocumentId" = only_env."generatedDocumentId"
  AND sa."status" = 'DRAFT';
