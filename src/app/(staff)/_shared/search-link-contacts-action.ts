"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { searchLinkContacts } from "@/server/forms/responses/search-link-contacts";

// Type-ahead for the Link contact dialog. Anyone without contacts:read gets an empty list. A search that failed says so, so the
// dialog never claims the contact does not exist.
export async function searchLinkContactsAction(
  query: string,
): Promise<{ ok: true; rows: { id: string; name: string; email: string | null }[] } | { ok: false }> {
  try {
    const ctx = await requireCtx();
    return { ok: true, rows: await searchLinkContacts(ctx, { query: typeof query === "string" ? query : "" }) };
  } catch (err) {
    if (err instanceof PermissionError) return { ok: true, rows: [] };
    logUnexpectedError("searchLinkContactsAction failed", err);
    return { ok: false };
  }
}
