-- CreateTable
CREATE TABLE "SignatureSpecimen" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "signatureFileId" TEXT,
    "initialsFileId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SignatureSpecimen_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SignatureSpecimen_workspaceId_idx" ON "SignatureSpecimen"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "SignatureSpecimen_workspaceId_userId_key" ON "SignatureSpecimen"("workspaceId", "userId");

-- AddForeignKey
ALTER TABLE "SignatureSpecimen" ADD CONSTRAINT "SignatureSpecimen_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SignatureSpecimen" ADD CONSTRAINT "SignatureSpecimen_workspaceId_signatureFileId_fkey" FOREIGN KEY ("workspaceId", "signatureFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SignatureSpecimen" ADD CONSTRAINT "SignatureSpecimen_workspaceId_initialsFileId_fkey" FOREIGN KEY ("workspaceId", "initialsFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
