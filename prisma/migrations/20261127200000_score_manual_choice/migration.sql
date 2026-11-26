-- CreateTable
CREATE TABLE "ScoreManualChoice" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "itemKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScoreManualChoice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScoreManualChoice_workspaceId_idx" ON "ScoreManualChoice"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "ScoreManualChoice_workspaceId_userId_itemKey_key" ON "ScoreManualChoice"("workspaceId", "userId", "itemKey");
