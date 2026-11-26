-- CreateEnum
CREATE TYPE "VaultFinancialKind" AS ENUM ('INVOICE', 'RECEIPT', 'BILL');

-- CreateEnum
CREATE TYPE "VaultReviewStatus" AS ENUM ('EXTRACTED', 'IN_REVIEW', 'APPROVED');

-- CreateTable
CREATE TABLE "VaultFinancialExtraction" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "kind" "VaultFinancialKind" NOT NULL DEFAULT 'INVOICE',
    "reviewStatus" "VaultReviewStatus" NOT NULL DEFAULT 'EXTRACTED',
    "vendorName" TEXT,
    "documentNumber" TEXT,
    "documentDate" DATE,
    "dueDate" DATE,
    "currency" VARCHAR(3),
    "subtotalCents" BIGINT,
    "taxCents" BIGINT,
    "totalCents" BIGINT,
    "flags" JSONB,
    "provider" TEXT,
    "model" TEXT,
    "extractedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "approvedByName" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VaultFinancialExtraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VaultExtractionLine" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "extractionId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(14,4) NOT NULL,
    "unitPriceCents" BIGINT NOT NULL,
    "amountCents" BIGINT NOT NULL,

    CONSTRAINT "VaultExtractionLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VaultFinancialExtraction_workspaceId_idx" ON "VaultFinancialExtraction"("workspaceId");

-- CreateIndex
CREATE INDEX "VaultFinancialExtraction_workspaceId_reviewStatus_idx" ON "VaultFinancialExtraction"("workspaceId", "reviewStatus");

-- CreateIndex
CREATE INDEX "VaultFinancialExtraction_workspaceId_documentDate_idx" ON "VaultFinancialExtraction"("workspaceId", "documentDate");

-- CreateIndex
CREATE UNIQUE INDEX "VaultFinancialExtraction_workspaceId_id_key" ON "VaultFinancialExtraction"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "VaultFinancialExtraction_workspaceId_documentId_key" ON "VaultFinancialExtraction"("workspaceId", "documentId");

-- CreateIndex
CREATE INDEX "VaultExtractionLine_workspaceId_idx" ON "VaultExtractionLine"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "VaultExtractionLine_workspaceId_id_key" ON "VaultExtractionLine"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "VaultExtractionLine_extractionId_position_key" ON "VaultExtractionLine"("extractionId", "position");

-- AddForeignKey
ALTER TABLE "VaultFinancialExtraction" ADD CONSTRAINT "VaultFinancialExtraction_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaultFinancialExtraction" ADD CONSTRAINT "VaultFinancialExtraction_workspaceId_documentId_fkey" FOREIGN KEY ("workspaceId", "documentId") REFERENCES "Document"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaultExtractionLine" ADD CONSTRAINT "VaultExtractionLine_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaultExtractionLine" ADD CONSTRAINT "VaultExtractionLine_workspaceId_extractionId_fkey" FOREIGN KEY ("workspaceId", "extractionId") REFERENCES "VaultFinancialExtraction"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;