-- CreateTable
CREATE TABLE "EsigningPinnedSigner" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "pinnedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EsigningPinnedSigner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EsigningPinnedSigner_workspaceId_idx" ON "EsigningPinnedSigner"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "EsigningPinnedSigner_workspaceId_contactId_key" ON "EsigningPinnedSigner"("workspaceId", "contactId");

-- AddForeignKey
ALTER TABLE "EsigningPinnedSigner" ADD CONSTRAINT "EsigningPinnedSigner_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsigningPinnedSigner" ADD CONSTRAINT "EsigningPinnedSigner_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
