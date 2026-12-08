"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { retrySharePointFiling } from "@/server/sharepoint/filing/retry-sharepoint-filing";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Queues a SharePoint filing that failed or needs a person once more.
export async function retryFilingAction(filingId: string): Promise<ActionResult> {
  try {
    await retrySharePointFiling(await requireCtx(), { filingId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/esigning");
  return { ok: true };
}
