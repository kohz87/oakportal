import type { Ctx } from "@/lib/ctx/types";
import type { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { isAllowedProofName } from "./proof-file-rules";

type ScopedDb = ReturnType<typeof getScopedDb>;

// A stored file may be proof only if it is in this workspace, the caller uploaded it, it is an allowed type,
// and no other deadline already uses it.
export async function assertProofFileRecordAllowed(ctx: Ctx, scoped: ScopedDb, deadlineId: string, fileId: string): Promise<void> {
  const fail = (): never => {
    throw new ValidationError("Proof file not found.", { proofFileId: ["Upload the proof file with this close request."] });
  };
  const file = await scoped.storedFile.findFirst({ where: { id: fileId }, select: { id: true, name: true, createdById: true } });
  if (!file || file.createdById !== ctx.userId) return fail();
  if (!isAllowedProofName(file.name)) return fail();
  const other = await scoped.deadlineOccurrence.findFirst({
    where: { closedProofFileId: fileId, id: { not: deadlineId } },
    select: { id: true },
  });
  if (other) fail();
}
