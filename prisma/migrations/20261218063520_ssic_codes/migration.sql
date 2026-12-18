-- CreateTable
CREATE TABLE "SsicCode" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "code" VARCHAR(5) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SsicCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SsicCode_workspaceId_archivedAt_idx" ON "SsicCode"("workspaceId", "archivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SsicCode_workspaceId_code_key" ON "SsicCode"("workspaceId", "code");

-- AddForeignKey
ALTER TABLE "SsicCode" ADD CONSTRAINT "SsicCode_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
