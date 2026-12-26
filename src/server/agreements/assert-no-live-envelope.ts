import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";

// Once the letter is out for signing, the draft is frozen. Voiding the envelope lifts the freeze. client: the transaction of the change, after it locked the letter, so that no send comes in between.
export async function assertNoLiveEnvelope(ctx: Ctx, generatedDocumentId: string, client?: ScopedTx): Promise<void> {
  const live = await (client ?? getScopedDb(ctx)).esigningEnvelopeDocument.findFirst({
    where: {
      generatedDocumentId,
      envelope: liveAgreementEnvelopeWhere(),
    },
    select: { id: true },
  });
  if (live) throw new ConflictError("This agreement is out for signing. Void the envelope before changing it.");
}
