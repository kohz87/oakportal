"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { updateCompany } from "@/server/companies/update-company";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Sets the risk rating from the Screening tab.
export async function setCompanyRiskAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await updateCompany(ctx, { companyId, riskRating: formText(formData, "riskRating") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
