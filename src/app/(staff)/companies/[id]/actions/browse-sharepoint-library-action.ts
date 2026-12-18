"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { LibraryListing } from "@/server/sharepoint/library-folder-types";
import { browseLibraryFolders } from "@/server/sharepoint/browse-library-folders";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// One page of the folders in a folder of the company's SharePoint library (the clients folder when no folder is given). Read only.
export async function browseSharePointLibraryAction(companyId: string, folderItemId: string | undefined, page: number, withTrail = true): Promise<ActionResult<{ listing: LibraryListing }>> {
  try {
    return { ok: true, listing: await browseLibraryFolders(await requireCtx(), { companyId, folderItemId, page, withTrail }) };
  } catch (err) {
    return mapActionError(err);
  }
}
