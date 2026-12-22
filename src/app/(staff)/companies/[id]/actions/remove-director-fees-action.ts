"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeDirectorFees } from "@/server/companies/remove-director-fees";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Removes one financial year's directors' fees from the Directors' fees card.
export async function removeDirectorFeesAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await removeDirectorFees(ctx, { companyId, feesId: formText(formData, "feesId") ?? "" });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
