"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { deliveryInput } from "../_lib/delivery-inputs";
import { deliveryPayloadSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import { saveRecipientsCore } from "./save-recipients-core";

// Saves step 4: delivery, access, expiry, reminders and completion options, with the signers' access setting.
export async function saveDeliveryAction(input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(deliveryPayloadSchema, input);
    await saveRecipientsCore(ctx, parsed);
    await setEnvelopeDelivery(ctx, {
      envelopeId: parsed.envelopeId,
      ...deliveryInput(parsed.delivery, new Date()),
    });
    revalidatePath("/documents/esigning");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
