-- The ID of each signature (SIG-XXXX-XXXX), and the mark of a document that goes along in an envelope to be read. Additive only: two nullable columns, no row is
-- changed. Empty means "as before": a signature made before this has no ID, a document has to be signed.

-- AlterTable
ALTER TABLE "EsigningEnvelopeRecipient" ADD COLUMN     "signatureId" VARCHAR(20);

-- AlterTable
ALTER TABLE "EsigningEnvelopeDocument" ADD COLUMN     "toRead" BOOLEAN;

-- CreateIndex
CREATE UNIQUE INDEX "EsigningEnvelopeRecipient_signatureId_key" ON "EsigningEnvelopeRecipient"("signatureId");
