"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Links the company to the folder a person picked inside the clients folder.
export async function linkSharePointFolderAction(companyId: string, folderItemId: string): Promise<ActionResult> {
  try {
    await linkCompanyFolder(await requireCtx(), { companyId, folderItemId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
