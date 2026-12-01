"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { getContactMergeSummaries, type ContactMergeSummary } from "@/server/contacts/get-contact-merge-summaries";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult } from "../../_shared/action-result";

// The records of a possible merge, side by side, for the merge dialog.
export async function loadMergeComparisonAction(contactIds: string[]): Promise<ActionResult<{ contacts: ContactMergeSummary[] }>> {
  try {
    const ctx = await requireCtx();
    return { ok: true, contacts: await getContactMergeSummaries(ctx, { contactIds }) };
  } catch (err) {
    return mapActionError(err);
  }
}
