-- CreateTable
CREATE TABLE "SavedConversation" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "messages" JSONB NOT NULL,
    "messageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavedConversation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SavedConversation_workspaceId_ownerId_updatedAt_idx" ON "SavedConversation"("workspaceId", "ownerId", "updatedAt");

-- AddForeignKey
ALTER TABLE "SavedConversation" ADD CONSTRAINT "SavedConversation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedConversation" ADD CONSTRAINT "SavedConversation_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

