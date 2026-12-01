"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult } from "../../_shared/action-result";

export interface MergeContactsInput {
  masterContactId: string;
  sourceContactIds: string[];
  idempotencyKey: string;
  matchingReasons: string[];
}

// Merges source contacts into the master. The idempotency key makes a repeated submit return the first result.
export async function mergeContactsAction(input: MergeContactsInput): Promise<ActionResult<{ masterContactId: string }>> {
  try {
    const ctx = await requireCtx();
    const result = await mergeContacts(ctx, input);
    revalidatePath("/contacts");
    revalidatePath("/contacts/" + input.masterContactId);
    // The merged-away records are archived, so their own pages must not show the old data.
    for (const sourceId of input.sourceContactIds) revalidatePath("/contacts/" + sourceId);
    return { ok: true, masterContactId: result.masterContactId };
  } catch (err) {
    return mapActionError(err);
  }
}
