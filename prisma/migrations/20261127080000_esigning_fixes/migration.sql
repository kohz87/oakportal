-- CreateEnum
CREATE TYPE "EsigningDeliveryMethod" AS ENUM ('SHARE_LINK', 'EMAIL');

-- DropForeignKey
ALTER TABLE "EsigningEmailDelivery" DROP CONSTRAINT "EsigningEmailDelivery_workspaceId_recipientId_fkey";

-- DropForeignKey
ALTER TABLE "EsigningEnvelopeEvent" DROP CONSTRAINT "EsigningEnvelopeEvent_workspaceId_recipientId_fkey";

-- AlterTable
ALTER TABLE "EsigningEnvelope" ADD COLUMN     "attachCertificate" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "copyCcOnCompletion" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "deliveryMethod" "EsigningDeliveryMethod" NOT NULL DEFAULT 'SHARE_LINK',
ADD COLUMN     "notifySignersOnCompletion" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "reminderMaxCount" INTEGER,
ADD COLUMN     "saveToSharePoint" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "EsigningEnvelopeRecipient" ADD COLUMN     "address" TEXT,
ADD COLUMN     "officerId" TEXT,
ADD COLUMN     "removedAt" TIMESTAMP(3),
ADD COLUMN     "requiresAccessCode" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "role" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "CompanyOfficer_workspaceId_id_key" ON "CompanyOfficer"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "EsigningEnvelopeRecipient_workspaceId_officerId_idx" ON "EsigningEnvelopeRecipient"("workspaceId", "officerId");

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeRecipient" ADD CONSTRAINT "EsigningEnvelopeRecipient_workspaceId_officerId_fkey" FOREIGN KEY ("workspaceId", "officerId") REFERENCES "CompanyOfficer"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEnvelopeEvent" ADD CONSTRAINT "EsigningEnvelopeEvent_workspaceId_recipientId_fkey" FOREIGN KEY ("workspaceId", "recipientId") REFERENCES "EsigningEnvelopeRecipient"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningEmailDelivery" ADD CONSTRAINT "EsigningEmailDelivery_workspaceId_recipientId_fkey" FOREIGN KEY ("workspaceId", "recipientId") REFERENCES "EsigningEnvelopeRecipient"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Exactly one document source per envelope document (SharePoint picks are stored as files; their drive and item ids are provenance only).
ALTER TABLE "EsigningEnvelopeDocument" ADD CONSTRAINT "EsigningEnvelopeDocument_one_source_check" CHECK (num_nonnulls("vaultDocumentId", "generatedDocumentId", "storedFileId") = 1);
