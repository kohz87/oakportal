import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { deliveryInput } from "../_lib/delivery-inputs";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { discardFreshDraft } from "./discard-fresh-draft";

// The envelope id to write to. The draft is created the first time a document is added, with the default delivery saved.
// Update permission is checked first, because a draft its creator cannot change could not be discarded either. If the
// delivery save fails, the draft just created is taken back and the error is passed on.
export async function ensureDraft(
  ctx: Ctx,
  input: { envelopeId: string | null; companyId: string | null; title: string },
): Promise<string> {
  if (input.envelopeId) return input.envelopeId;
  await requirePermission(ctx, "esigning", "update");
  const now = new Date();
  const created = await createEnvelopeDraft(ctx, { title: input.title.slice(0, 200), companyId: input.companyId });
  try {
    await setEnvelopeDelivery(ctx, { envelopeId: created.envelopeId, ...deliveryInput(initialWizardState(null, null).delivery, now) });
  } catch (err) {
    await discardFreshDraft(ctx, created.envelopeId, true);
    throw err;
  }
  return created.envelopeId;
}
