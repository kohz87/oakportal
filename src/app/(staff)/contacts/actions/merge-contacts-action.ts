"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { actionErrorOf } from "./action-error";
import type { ActionResult } from "./action-result";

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
    return { ok: true, masterContactId: result.masterContactId };
  } catch (err) {
    return actionErrorOf(err);
  }
}
