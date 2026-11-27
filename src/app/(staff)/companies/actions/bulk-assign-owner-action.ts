"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { bulkAssignCompanyOwner } from "@/server/companies/bulk-assign-company-owner";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import type { BulkCompanyResult } from "@/server/companies/run-bulk-companies";
import { readBulkCompanyIds } from "../_lib/read-bulk-company-ids";

// The owner choice is a workspace member id, or blank to clear the owner. The service refuses anyone else.
export async function bulkAssignOwnerAction(_previous: unknown, formData: FormData): Promise<ActionResult<BulkCompanyResult>> {
  try {
    const ctx = await requireCtx();
    const result = await bulkAssignCompanyOwner(ctx, { companyIds: readBulkCompanyIds(formData), ownerUserId: formText(formData, "owner") ?? null });
    revalidatePath("/companies");
    return { ok: true, ...result };
  } catch (err) {
    return mapActionError(err);
  }
}
