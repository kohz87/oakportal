-- CreateEnum
CREATE TYPE "CalendarSourceKind" AS ENUM ('DEADLINE', 'TASK');

-- AlterTable
ALTER TABLE "Communication" ADD COLUMN     "webUrl" VARCHAR(2048);

-- AlterTable
ALTER TABLE "OutboxEmail" ADD COLUMN     "transport" VARCHAR(16);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "microsoftOid" VARCHAR(64);

-- CreateTable
CREATE TABLE "MailboxSyncState" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "folder" VARCHAR(20) NOT NULL,
    "deltaLink" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "lastStatus" VARCHAR(20),
    "lastError" VARCHAR(500),
    "messagesSeen" INTEGER NOT NULL DEFAULT 0,
    "messagesLinked" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MailboxSyncState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MailboxMessageLink" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "internetMessageId" VARCHAR(998) NOT NULL,
    "companyId" TEXT NOT NULL,
    "communicationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MailboxMessageLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalendarEventLink" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "sourceKind" "CalendarSourceKind" NOT NULL,
    "sourceId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "contentHash" VARCHAR(64) NOT NULL,
    "syncedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CalendarEventLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FirmCalendar" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "calendarId" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirmCalendar_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MailboxSyncState_workspaceId_idx" ON "MailboxSyncState"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "MailboxSyncState_workspaceId_connectorId_folder_key" ON "MailboxSyncState"("workspaceId", "connectorId", "folder");

-- CreateIndex
CREATE INDEX "MailboxMessageLink_workspaceId_connectorId_idx" ON "MailboxMessageLink"("workspaceId", "connectorId");

-- CreateIndex
CREATE INDEX "MailboxMessageLink_communicationId_idx" ON "MailboxMessageLink"("communicationId");

-- CreateIndex
CREATE UNIQUE INDEX "MailboxMessageLink_workspaceId_companyId_internetMessageId_key" ON "MailboxMessageLink"("workspaceId", "companyId", "internetMessageId");

-- CreateIndex
CREATE INDEX "CalendarEventLink_workspaceId_connectorId_idx" ON "CalendarEventLink"("workspaceId", "connectorId");

-- CreateIndex
CREATE UNIQUE INDEX "CalendarEventLink_workspaceId_connectorId_sourceKind_source_key" ON "CalendarEventLink"("workspaceId", "connectorId", "sourceKind", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "FirmCalendar_workspaceId_connectorId_key" ON "FirmCalendar"("workspaceId", "connectorId");

-- CreateIndex
CREATE UNIQUE INDEX "User_microsoftOid_key" ON "User"("microsoftOid");

-- AddForeignKey
ALTER TABLE "MailboxSyncState" ADD CONSTRAINT "MailboxSyncState_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MailboxSyncState" ADD CONSTRAINT "MailboxSyncState_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MailboxMessageLink" ADD CONSTRAINT "MailboxMessageLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MailboxMessageLink" ADD CONSTRAINT "MailboxMessageLink_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MailboxMessageLink" ADD CONSTRAINT "MailboxMessageLink_workspaceId_companyId_fkey" FOREIGN KEY ("workspaceId", "companyId") REFERENCES "Company"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MailboxMessageLink" ADD CONSTRAINT "MailboxMessageLink_communicationId_fkey" FOREIGN KEY ("communicationId") REFERENCES "Communication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEventLink" ADD CONSTRAINT "CalendarEventLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEventLink" ADD CONSTRAINT "CalendarEventLink_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirmCalendar" ADD CONSTRAINT "FirmCalendar_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirmCalendar" ADD CONSTRAINT "FirmCalendar_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

