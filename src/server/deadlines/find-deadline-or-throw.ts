import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

type ScopedDb = ReturnType<typeof getScopedDb>;

export async function findDeadlineOrThrow(scoped: ScopedDb, deadlineId: string) {
  const row = await scoped.deadlineOccurrence.findFirst({ where: { id: deadlineId } });
  if (!row) throw new NotFoundError("Deadline not found.");
  return row;
}
