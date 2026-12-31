"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { listContactResponses, type ContactResponseRow } from "@/server/contacts/from-response/list-contact-responses";

// The form submissions a new contact can be filled in from. A search that failed says so, so the page never claims there are none.
export async function searchContactResponsesAction(query: string): Promise<{ ok: true; rows: ContactResponseRow[] } | { ok: false }> {
  try {
    return { ok: true, rows: await listContactResponses(await requireCtx(), typeof query === "string" ? query : "") };
  } catch (err) {
    logUnexpectedError("searchContactResponsesAction failed", err);
    return { ok: false };
  }
}
