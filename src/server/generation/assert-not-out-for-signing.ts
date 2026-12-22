import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { effectiveStatusWhere } from "@/server/esigning/effective-status-where";

// A document that is sitting in an envelope that has been sent and not finished must not be unlocked or changed: the signers
// would sign the old text while the document says something else. A completed, voided, declined or unsent envelope does not block.
// A change passes its own transaction, after locking the document (lockGeneratedDocument): a send locks it too, so the answer still holds when
// the change is made.
export async function assertNotOutForSigning(ctx: Ctx, generatedDocumentId: string, { before = "unlocking", client }: { before?: string; client?: ScopedTx } = {}): Promise<void> {
  const live = await (client ?? getScopedDb(ctx)).esigningEnvelopeDocument.findFirst({
    where: { generatedDocumentId, envelope: { deletedAt: null, ...effectiveStatusWhere(["SENT", "IN_PROGRESS"], new Date()) } as never },
    select: { id: true },
  });
  if (live) throw new ConflictError("This document is out for signing. Void the envelope before " + before + ".");
}
