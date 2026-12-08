"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { unlinkCompanyFolder } from "@/server/sharepoint/unlink-company-folder";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Forgets the company's linked SharePoint folder (the folder itself is left alone).
export async function unlinkSharePointFolderAction(companyId: string): Promise<ActionResult> {
  try {
    await unlinkCompanyFolder(await requireCtx(), { companyId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
