"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeFinancialPeriod } from "@/server/companies/remove-financial-period";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateWork } from "../../../_shared/revalidate-work";
import { revalidateCompany } from "./revalidate-company";

// Removes a stored financial period from the Services tab; the deadlines are re-planned.
export async function removeFinancialPeriodAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await removeFinancialPeriod(ctx, { companyId, periodId: formText(formData, "periodId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  revalidateWork();
  return { ok: true };
}
