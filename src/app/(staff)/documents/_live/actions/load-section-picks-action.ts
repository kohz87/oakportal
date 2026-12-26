"use server";

import type { LibraryPick } from "@/components/sections/LibraryPicks";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// The sections of the library to add to a document, read when somebody wants to add one; none for somebody who may not read the library, who can still write their own.
export async function loadSectionPicksAction(): Promise<ActionResult<{ sections: LibraryPick[] }>> {
  try {
    const ctx = await requireCtx();
    if (!(await hasPermission(ctx, "partials", "read"))) return { ok: true, sections: [] };
    return { ok: true, sections: (await listLibrarySections(ctx)).map(({ name, label, kind, first, stop }) => ({ name, label, kind, first, ...(stop ? { stop } : {}) })) };
  } catch (err) {
    return mapActionError(err);
  }
}
