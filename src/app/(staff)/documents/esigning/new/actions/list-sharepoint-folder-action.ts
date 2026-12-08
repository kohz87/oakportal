"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { listPickerFolder, type PickerListing } from "@/server/sharepoint/picker/list-picker-folder";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// The folders and PDFs in one SharePoint folder of the picker (the company's folder, or Clients for an ad hoc envelope).
export async function listSharePointFolderAction(envelopeId: string | null, companyId: string | null, folderItemId?: string): Promise<ActionResult<{ listing: PickerListing }>> {
  try {
    return { ok: true, listing: await listPickerFolder(await requireCtx(), { envelopeId, companyId, folderItemId }) };
  } catch (err) {
    return mapActionError(err);
  }
}
