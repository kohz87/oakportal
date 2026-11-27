"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { bulkSetCompanyStage } from "@/server/companies/bulk-set-company-stage";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import type { BulkCompanyResult } from "@/server/companies/run-bulk-companies";
import { readBulkCompanyIds } from "../_lib/read-bulk-company-ids";

// Moves every ticked company to the chosen stage.
export async function bulkSetStageAction(_previous: unknown, formData: FormData): Promise<ActionResult<BulkCompanyResult>> {
  try {
    const ctx = await requireCtx();
    const result = await bulkSetCompanyStage(ctx, { companyIds: readBulkCompanyIds(formData), stage: formText(formData, "stage") });
    revalidatePath("/companies");
    return { ok: true, ...result };
  } catch (err) {
    return mapActionError(err);
  }
}
