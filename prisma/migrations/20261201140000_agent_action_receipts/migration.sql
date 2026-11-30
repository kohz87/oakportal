-- CreateTable
CREATE TABLE "AgentActionReceipt" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "tool" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "argsDigest" TEXT,
    "result" JSONB,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentActionReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AgentActionReceipt_workspaceId_idx" ON "AgentActionReceipt"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "AgentActionReceipt_workspaceId_tokenId_tool_key_key" ON "AgentActionReceipt"("workspaceId", "tokenId", "tool", "key");

-- AddForeignKey
ALTER TABLE "AgentActionReceipt" ADD CONSTRAINT "AgentActionReceipt_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
