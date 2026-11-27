-- CreateEnum
CREATE TYPE "OakcloudImportStatus" AS ENUM ('UPLOADED', 'PREVIEWING', 'PREVIEWED', 'IMPORTING', 'DONE', 'FAILED');

-- CreateTable
CREATE TABLE "OakcloudImport" (
    "id" TEXT NOT NULL,
    "status" "OakcloudImportStatus" NOT NULL DEFAULT 'UPLOADED',
    "fileName" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "storedPath" TEXT,
    "sha256" TEXT NOT NULL,
    "startedById" TEXT,
    "startedInWorkspaceId" TEXT,
    "progressJson" JSONB,
    "dryRunReport" JSONB,
    "finalReport" JSONB,
    "errorCode" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OakcloudImport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OakcloudImport_createdAt_idx" ON "OakcloudImport"("createdAt");