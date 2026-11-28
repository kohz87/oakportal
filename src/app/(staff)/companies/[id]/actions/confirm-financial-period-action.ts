"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { confirmFinancialPeriod } from "@/server/companies/confirm-financial-period";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateWork } from "../../../_shared/revalidate-work";
import { revalidateCompany } from "./revalidate-company";

// Confirms a financial period from the Services tab; the deadlines are re-planned, so the work screens refresh too.
export async function confirmFinancialPeriodAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await confirmFinancialPeriod(ctx, {
      companyId,
      periodStart: formText(formData, "periodStart"),
      periodEnd: formText(formData, "periodEnd"),
      notes: formText(formData, "notes"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  revalidateWork();
  return { ok: true };
}
