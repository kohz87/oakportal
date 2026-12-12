"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { searchPickerFolder, type PickerSearch } from "@/server/sharepoint/picker/search-picker-folder";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Searches the PDFs in a SharePoint folder of the picker and everything below it. Read only, so nothing is revalidated.
export async function searchSharePointFolderAction(envelopeId: string | null, companyId: string | null, folderItemId: string | undefined, query: string): Promise<ActionResult<{ search: PickerSearch }>> {
  try {
    return { ok: true, search: await searchPickerFolder(await requireCtx(), { envelopeId, companyId, folderItemId, query }) };
  } catch (err) {
    return mapActionError(err);
  }
}
