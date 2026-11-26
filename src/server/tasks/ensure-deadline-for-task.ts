import { NotFoundError, ValidationError } from "@/lib/errors";
import type { ScopedTx } from "@/server/pipelines/scoped-tx";

// A task can only link a deadline of its own workspace; when the task has a company, the deadline must be that company's.
export async function ensureDeadlineForTask(tx: ScopedTx, deadlineOccurrenceId: string, companyId: string | null): Promise<void> {
  const deadline = await tx.deadlineOccurrence.findFirst({ where: { id: deadlineOccurrenceId }, select: { id: true, companyId: true } });
  if (!deadline) throw new NotFoundError("Deadline not found.");
  if (companyId && deadline.companyId !== companyId) {
    throw new ValidationError("The deadline belongs to another company.", { deadlineOccurrenceId: ["Pick a deadline of the same company."] });
  }
}
