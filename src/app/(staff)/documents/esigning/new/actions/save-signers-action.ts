"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { recipientsPayloadSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import { saveRecipientsCore } from "./save-recipients-core";

export interface SavedRecipient {
  id: string;
  name: string;
}

// Saves step 2: the signers (with their documents, order and groups) and the CC copies.
export async function saveSignersAction(input: unknown): Promise<ActionResult<{ recipients: SavedRecipient[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(recipientsPayloadSchema, input);
    const recipients = await saveRecipientsCore(ctx, parsed);
    revalidatePath("/documents/esigning");
    return { ok: true, recipients };
  } catch (err) {
    return mapActionError(err);
  }
}
