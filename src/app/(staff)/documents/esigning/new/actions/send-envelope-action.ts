"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { deliveryInput } from "../_lib/delivery-inputs";
import { sendPayloadSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import type { SendProblem } from "./send-problem";
import { saveRecipientsCore } from "./save-recipients-core";

export interface SendOutcome {
  sent: boolean;
  problems: SendProblem[];
  links: { recipientId: string; name: string; url: string }[];
  // Signers whose email could not be sent. Their links still work.
  emailFailed: string[];
  // Signers whose email may have gone out. Check Sent Items.
  emailMaybeSent: string[];
}

// Save as draft keeps the envelope in draft. Create links or send checks the envelope, then sends it.
export async function sendEnvelopeAction(input: unknown): Promise<ActionResult<SendOutcome>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(sendPayloadSchema, input);
    await saveRecipientsCore(ctx, parsed);
    await setEnvelopeDelivery(ctx, { envelopeId: parsed.envelopeId, ...deliveryInput(parsed.delivery, new Date()) });
    if (parsed.mode === "draft") {
      revalidatePath("/documents/esigning");
      return { ok: true, sent: false, problems: [], links: [], emailFailed: [], emailMaybeSent: [] };
    }
    const check = await validateEnvelopeForSend(ctx, { envelopeId: parsed.envelopeId });
    if (!check.ok) return { ok: true, sent: false, problems: check.problems, links: [], emailFailed: [], emailMaybeSent: [] };
    const result = await sendEnvelope(ctx, { envelopeId: parsed.envelopeId });
    revalidatePath("/documents/esigning");
    return { ok: true, sent: true, problems: [], links: result.links, emailFailed: result.emailFailed, emailMaybeSent: result.emailMaybeSent };
  } catch (err) {
    return mapActionError(err);
  }
}
