"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setCompanyStage } from "@/server/companies/set-company-stage";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Moves the company to the stage picked on a chip.
export async function setCompanyStageAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await setCompanyStage(ctx, { companyId, stage: formText(formData, "stage"), expectedStage: formText(formData, "expectedStage") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
