"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { findCompanyFolderCandidates } from "@/server/sharepoint/find-company-folder-candidates";
import type { FolderCandidates } from "@/server/sharepoint/company-folder-types";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// The folders in the clients folder that look like this company's, for a person to pick from.
export async function findSharePointFoldersAction(companyId: string): Promise<ActionResult<{ candidates: FolderCandidates }>> {
  try {
    return { ok: true, candidates: await findCompanyFolderCandidates(await requireCtx(), { companyId }) };
  } catch (err) {
    return mapActionError(err);
  }
}
