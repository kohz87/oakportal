import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// Checks that a linked contact exists (and is not archived) in the caller's workspace before it is written to a
// company child row.
export async function assertContactExists(ctx: Ctx, contactId: string | null | undefined): Promise<void> {
  if (!contactId) return;
  const contact = await getScopedDb(ctx).contact.findFirst({
    where: { id: contactId, deletedAt: null },
    select: { id: true },
  });
  if (!contact) throw new NotFoundError("Linked contact not found.");
}
