import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError } from "@/lib/errors";
import { lockPartial } from "../lock-partial";

// A section can be made the scope of work of a service only while it is not in the recycle bin. It is held until the caller's transaction ends, so a move to the bin at the same moment waits and then sees the
// service.
export async function assertScopeAvailable(tx: ScopedTx, workspaceId: string, sectionId: string): Promise<void> {
  await lockPartial(tx, workspaceId, sectionId);
  const section = await tx.templatePartial.findFirst({ where: { id: sectionId }, select: { name: true, displayName: true, deletedAt: true } });
  if (!section) throw new NotFoundError("Scope of work not found.");
  if (section.deletedAt) throw new NotFoundError("The scope of work " + (section.displayName ?? section.name) + " is in the recycle bin. Restore it there, or choose another.");
}
