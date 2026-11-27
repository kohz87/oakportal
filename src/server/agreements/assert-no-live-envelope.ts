import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";

// Once the letter is out for signing, the draft is frozen. Voiding the envelope lifts the freeze.
export async function assertNoLiveEnvelope(ctx: Ctx, generatedDocumentId: string): Promise<void> {
  const live = await getScopedDb(ctx).esigningEnvelopeDocument.findFirst({
    where: {
      generatedDocumentId,
      envelope: liveAgreementEnvelopeWhere(),
    },
    select: { id: true },
  });
  if (live) throw new ConflictError("This agreement is out for signing. Void the envelope before changing it.");
}
