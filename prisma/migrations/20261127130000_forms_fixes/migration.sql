-- AlterTable
ALTER TABLE "FormDraft" ADD COLUMN     "contactLinkId" TEXT;

-- CreateIndex
CREATE INDEX "FormDraft_workspaceId_contactLinkId_idx" ON "FormDraft"("workspaceId", "contactLinkId");
