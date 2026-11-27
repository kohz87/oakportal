import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { effectiveStatusWhere } from "@/server/esigning/effective-status-where";

// A person activating by hand must not race the client: while the letter is out (sent or being signed), activation
// waits for the envelope. A completed envelope does not block it, and neither does an unsent draft envelope.
export async function assertNoSigningInProgress(ctx: Ctx, generatedDocumentId: string): Promise<void> {
  const live = await getScopedDb(ctx).esigningEnvelopeDocument.findFirst({
    where: { generatedDocumentId, envelope: { deletedAt: null, ...effectiveStatusWhere(["SENT", "IN_PROGRESS"], new Date()) } as never },
    select: { id: true },
  });
  if (live) throw new ConflictError("The letter is out for signing. Void the envelope or wait for the client to sign.");
}
