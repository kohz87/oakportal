-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "deadlineOccurrenceId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "DeadlineOccurrence_workspaceId_id_key" ON "DeadlineOccurrence"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "Task_workspaceId_deadlineOccurrenceId_idx" ON "Task"("workspaceId", "deadlineOccurrenceId");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_workspaceId_deadlineOccurrenceId_fkey" FOREIGN KEY ("workspaceId", "deadlineOccurrenceId") REFERENCES "DeadlineOccurrence"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

