"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadPlacedFields } from "../_data/load-placed-fields";
import { recipientsPayloadSchema } from "../_lib/wizard-schemas";
import type { WizardField } from "../_lib/wizard-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import { saveRecipientsCore } from "./save-recipients-core";

export interface SavedRecipient {
  id: string;
  name: string;
}

// Saves step 2: the signers (with their documents, order and groups) and the CC copies. placed: the fields a new signer got on their signature blocks.
export async function saveSignersAction(input: unknown): Promise<ActionResult<{ recipients: SavedRecipient[]; placed?: WizardField[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(recipientsPayloadSchema, input);
    const { recipients, placedFieldIds } = await saveRecipientsCore(ctx, parsed);
    revalidatePath("/documents/esigning");
    return { ok: true, recipients, placed: await loadPlacedFields(ctx, parsed.envelopeId, placedFieldIds) };
  } catch (err) {
    return mapActionError(err);
  }
}
