import type { Ctx } from "@/lib/ctx/types";
import { discardEnvelopeDraft } from "@/server/esigning/discard-envelope-draft";

// Takes back a draft this request just created when its first document was refused, so a failed Add leaves nothing behind.
// Returns the id the wizard should keep: the draft's, or null once it is gone.
export async function discardFreshDraft(ctx: Ctx, envelopeId: string, created: boolean): Promise<string | null> {
  if (!created) return envelopeId;
  try {
    await discardEnvelopeDraft(ctx, { envelopeId });
    return null;
  } catch {
    return envelopeId;
  }
}
