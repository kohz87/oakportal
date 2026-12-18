"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { FolderNotLinkedError } from "@/server/sharepoint/picker/folder-not-linked-error";
import { listPickerFolder, type PickerListing } from "@/server/sharepoint/picker/list-picker-folder";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// The folders and PDFs in one SharePoint folder of the picker (the company's folder, or the clients folder for an ad hoc envelope). A null listing means
// the company has no folder linked, which the picker shows as a notice rather than an error.
export async function listSharePointFolderAction(envelopeId: string | null, companyId: string | null, folderItemId?: string, page = 1, withTrail = true): Promise<ActionResult<{ listing: PickerListing | null }>> {
  try {
    return { ok: true, listing: await listPickerFolder(await requireCtx(), { envelopeId, companyId, folderItemId, page, withTrail }) };
  } catch (err) {
    if (err instanceof FolderNotLinkedError) return { ok: true, listing: null };
    return mapActionError(err);
  }
}
