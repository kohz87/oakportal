"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { resolveSharePointFiling } from "@/server/sharepoint/filing/resolve-sharepoint-filing";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Closes a SharePoint filing a person dealt with by hand, with a note.
export async function resolveFilingAction(filingId: string, note: string): Promise<ActionResult> {
  try {
    await resolveSharePointFiling(await requireCtx(), { filingId, note });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/esigning");
  return { ok: true };
}
