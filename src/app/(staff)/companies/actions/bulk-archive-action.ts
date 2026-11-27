"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { bulkArchiveCompanies } from "@/server/companies/bulk-archive-companies";
import type { ActionResult } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";
import type { BulkCompanyResult } from "@/server/companies/run-bulk-companies";
import { readBulkCompanyIds } from "../_lib/read-bulk-company-ids";

// Archives every ticked company (soft delete). The list asks for a confirmation before this runs.
export async function bulkArchiveAction(_previous: unknown, formData: FormData): Promise<ActionResult<BulkCompanyResult>> {
  try {
    const ctx = await requireCtx();
    const result = await bulkArchiveCompanies(ctx, { companyIds: readBulkCompanyIds(formData),  });
    revalidatePath("/companies");
    return { ok: true, ...result };
  } catch (err) {
    return mapActionError(err);
  }
}
