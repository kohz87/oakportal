-- CreateEnum
CREATE TYPE "BackupStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'RESTORING', 'RESTORED', 'DELETED');

-- CreateEnum
CREATE TYPE "BackupType" AS ENUM ('MANUAL', 'SCHEDULED');

-- CreateEnum
CREATE TYPE "SystemBackupSource" AS ENUM ('MANUAL', 'SCHEDULED', 'UPLOADED');

-- CreateEnum
CREATE TYPE "SharePointCopyStatus" AS ENUM ('UPLOADING', 'UPLOADED', 'FAILED');

-- CreateEnum
CREATE TYPE "ConnectorTestStatus" AS ENUM ('PASSED', 'FAILED');

-- CreateEnum
CREATE TYPE "ScoreConnectionStatus" AS ENUM ('CONNECTED', 'DISCONNECTED');

-- AlterTable
ALTER TABLE "Connector" ADD COLUMN     "lastTestMessage" TEXT,
ADD COLUMN     "lastTestStatus" "ConnectorTestStatus",
ADD COLUMN     "lastTestedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "WorkspaceBackup" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT,
    "backupType" "BackupType" NOT NULL DEFAULT 'MANUAL',
    "status" "BackupStatus" NOT NULL DEFAULT 'PENDING',
    "storedFileId" TEXT,
    "manifestJson" JSONB,
    "databaseSizeBytes" BIGINT NOT NULL DEFAULT 0,
    "filesSizeBytes" BIGINT NOT NULL DEFAULT 0,
    "totalSizeBytes" BIGINT NOT NULL DEFAULT 0,
    "filesCount" INTEGER NOT NULL DEFAULT 0,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "currentStep" TEXT,
    "errorMessage" TEXT,
    "errorDetails" JSONB,
    "restoredAt" TIMESTAMP(3),
    "restoredById" TEXT,
    "retentionDays" INTEGER,
    "expiresAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "WorkspaceBackup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackupSchedule" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "cronPattern" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Singapore',
    "retentionDays" INTEGER NOT NULL DEFAULT 30,
    "maxBackups" INTEGER NOT NULL DEFAULT 10,
    "lastRunAt" TIMESTAMP(3),
    "lastBackupId" TEXT,
    "nextRunAt" TIMESTAMP(3),
    "lastError" TEXT,
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BackupSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemBackup" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" "SystemBackupSource" NOT NULL DEFAULT 'MANUAL',
    "status" "BackupStatus" NOT NULL DEFAULT 'PENDING',
    "archiveKey" TEXT,
    "sizeBytes" BIGINT NOT NULL DEFAULT 0,
    "rowsCount" INTEGER NOT NULL DEFAULT 0,
    "filesCount" INTEGER NOT NULL DEFAULT 0,
    "manifestJson" JSONB,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "currentStep" TEXT,
    "errorMessage" TEXT,
    "createdById" TEXT,
    "restoredAt" TIMESTAMP(3),
    "restoredById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "sharePointStatus" "SharePointCopyStatus",
    "sharePointItemId" TEXT,
    "sharePointWebUrl" TEXT,
    "sharePointError" TEXT,
    "sharePointUploadedAt" TIMESTAMP(3),

    CONSTRAINT "SystemBackup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackupSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "passwordCiphertext" TEXT,
    "passwordUpdatedAt" TIMESTAMP(3),
    "scheduleEnabled" BOOLEAN NOT NULL DEFAULT false,
    "cronPattern" TEXT NOT NULL DEFAULT '0 2 * * *',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Singapore',
    "maxBackups" INTEGER NOT NULL DEFAULT 14,
    "nextRunAt" TIMESTAMP(3),
    "lastRunAt" TIMESTAMP(3),
    "lastBackupId" TEXT,
    "lastError" TEXT,
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,
    "sharePointConnectorId" TEXT,
    "sharePointDriveId" TEXT,
    "sharePointFolderId" TEXT,
    "sharePointFolderName" TEXT,
    "sharePointFolderUrl" TEXT,
    "sharePointMaxBackups" INTEGER NOT NULL DEFAULT 30,

    CONSTRAINT "BackupSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConnectorUsageLog" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "userId" TEXT,
    "model" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "totalTokens" INTEGER NOT NULL DEFAULT 0,
    "costCents" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER,
    "operation" TEXT,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "errorMessage" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConnectorUsageLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConnectorModelConfig" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConnectorModelConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpToolSetting" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "toolName" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "McpToolSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentToken" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "tokenPrefix" TEXT NOT NULL,
    "scopes" TEXT[],
    "createdById" TEXT NOT NULL,
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoreConnection" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "baseUrl" TEXT NOT NULL,
    "status" "ScoreConnectionStatus" NOT NULL DEFAULT 'DISCONNECTED',
    "connectedAt" TIMESTAMP(3),
    "tokenId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScoreConnection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WorkspaceBackup_workspaceId_createdAt_idx" ON "WorkspaceBackup"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "WorkspaceBackup_workspaceId_status_idx" ON "WorkspaceBackup"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "WorkspaceBackup_workspaceId_storedFileId_idx" ON "WorkspaceBackup"("workspaceId", "storedFileId");

-- CreateIndex
CREATE INDEX "WorkspaceBackup_expiresAt_idx" ON "WorkspaceBackup"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "BackupSchedule_workspaceId_key" ON "BackupSchedule"("workspaceId");

-- CreateIndex
CREATE INDEX "SystemBackup_status_idx" ON "SystemBackup"("status");

-- CreateIndex
CREATE INDEX "SystemBackup_createdAt_idx" ON "SystemBackup"("createdAt");

-- CreateIndex
CREATE INDEX "ConnectorUsageLog_workspaceId_createdAt_idx" ON "ConnectorUsageLog"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "ConnectorUsageLog_connectorId_createdAt_idx" ON "ConnectorUsageLog"("connectorId", "createdAt");

-- CreateIndex
CREATE INDEX "ConnectorUsageLog_userId_idx" ON "ConnectorUsageLog"("userId");

-- CreateIndex
CREATE INDEX "ConnectorModelConfig_workspaceId_idx" ON "ConnectorModelConfig"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectorModelConfig_connectorId_modelId_key" ON "ConnectorModelConfig"("connectorId", "modelId");

-- CreateIndex
CREATE UNIQUE INDEX "McpToolSetting_workspaceId_toolName_key" ON "McpToolSetting"("workspaceId", "toolName");

-- CreateIndex
CREATE UNIQUE INDEX "AgentToken_tokenHash_key" ON "AgentToken"("tokenHash");

-- CreateIndex
CREATE INDEX "AgentToken_workspaceId_idx" ON "AgentToken"("workspaceId");

-- CreateIndex
CREATE INDEX "AgentToken_createdById_idx" ON "AgentToken"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "AgentToken_workspaceId_id_key" ON "AgentToken"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ScoreConnection_workspaceId_key" ON "ScoreConnection"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "ScoreConnection_workspaceId_tokenId_key" ON "ScoreConnection"("workspaceId", "tokenId");

-- AddForeignKey
ALTER TABLE "WorkspaceBackup" ADD CONSTRAINT "WorkspaceBackup_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceBackup" ADD CONSTRAINT "WorkspaceBackup_workspaceId_storedFileId_fkey" FOREIGN KEY ("workspaceId", "storedFileId") REFERENCES "StoredFile"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BackupSchedule" ADD CONSTRAINT "BackupSchedule_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectorUsageLog" ADD CONSTRAINT "ConnectorUsageLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectorUsageLog" ADD CONSTRAINT "ConnectorUsageLog_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectorUsageLog" ADD CONSTRAINT "ConnectorUsageLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectorModelConfig" ADD CONSTRAINT "ConnectorModelConfig_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectorModelConfig" ADD CONSTRAINT "ConnectorModelConfig_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpToolSetting" ADD CONSTRAINT "McpToolSetting_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentToken" ADD CONSTRAINT "AgentToken_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentToken" ADD CONSTRAINT "AgentToken_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreConnection" ADD CONSTRAINT "ScoreConnection_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreConnection" ADD CONSTRAINT "ScoreConnection_workspaceId_tokenId_fkey" FOREIGN KEY ("workspaceId", "tokenId") REFERENCES "AgentToken"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
