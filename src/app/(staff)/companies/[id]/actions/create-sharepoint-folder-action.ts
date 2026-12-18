"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createCompanyFolder } from "@/server/sharepoint/create-company-folder";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Makes <clients folder> › <company> in SharePoint and links the company to it.
export async function createSharePointFolderAction(companyId: string): Promise<ActionResult> {
  try {
    await createCompanyFolder(await requireCtx(), { companyId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
