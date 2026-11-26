-- Clean up any rows whose workspace or person no longer exists, then add the foreign keys.
DELETE FROM "ScoreManualChoice" WHERE "workspaceId" NOT IN (SELECT "id" FROM "Workspace") OR "userId" NOT IN (SELECT "id" FROM "User");

-- CreateIndex
CREATE INDEX "ScoreManualChoice_userId_idx" ON "ScoreManualChoice"("userId");

-- AddForeignKey
ALTER TABLE "ScoreManualChoice" ADD CONSTRAINT "ScoreManualChoice_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreManualChoice" ADD CONSTRAINT "ScoreManualChoice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
