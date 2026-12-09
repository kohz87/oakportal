"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { verifyCompanyFolder } from "@/server/sharepoint/verify-company-folder";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Checks the linked folder is still there and refreshes its name.
export async function verifySharePointFolderAction(companyId: string): Promise<ActionResult> {
  try {
    await verifyCompanyFolder(await requireCtx(), { companyId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
