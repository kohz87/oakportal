"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { LibrarySearch } from "@/server/sharepoint/library-folder-types";
import { searchLibraryFolders } from "@/server/sharepoint/search-library-folders";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Folders in the company's SharePoint clients folder whose names contain the words typed. Read only.
export async function searchSharePointLibraryAction(companyId: string, query: string): Promise<ActionResult<{ search: LibrarySearch }>> {
  try {
    return { ok: true, search: await searchLibraryFolders(await requireCtx(), { companyId, query }) };
  } catch (err) {
    return mapActionError(err);
  }
}
