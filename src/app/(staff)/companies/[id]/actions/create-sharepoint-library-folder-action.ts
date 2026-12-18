"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createLibraryFolder } from "@/server/sharepoint/create-library-folder";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Makes a folder with the typed name inside the folder being browsed and links the company to it.
export async function createSharePointLibraryFolderAction(companyId: string, parentItemId: string, name: string): Promise<ActionResult> {
  try {
    await createLibraryFolder(await requireCtx(), { companyId, parentItemId, name });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
