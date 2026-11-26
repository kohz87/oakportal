import type { Ctx } from "@/lib/ctx/types";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { deliveryInput } from "../_lib/delivery-inputs";
import { initialWizardState } from "../_lib/initial-wizard-state";

// The envelope id to write to. The draft is created the first time a document is added, with the default delivery saved.
export async function ensureDraft(
  ctx: Ctx,
  input: { envelopeId: string | null; companyId: string | null; title: string },
): Promise<string> {
  if (input.envelopeId) return input.envelopeId;
  const now = new Date();
  const created = await createEnvelopeDraft(ctx, { title: input.title.slice(0, 200), companyId: input.companyId });
  await setEnvelopeDelivery(ctx, { envelopeId: created.envelopeId, ...deliveryInput(initialWizardState(null, null).delivery, now) });
  return created.envelopeId;
}
