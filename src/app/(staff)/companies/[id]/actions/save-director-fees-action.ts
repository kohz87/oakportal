"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { saveDirectorFees } from "@/server/companies/save-director-fees";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { dollarsToCents } from "../../_lib/dollars-to-cents";
import { revalidateCompany } from "./revalidate-company";

// Adds or changes one financial year's directors' fees from the Directors' fees card. A blank feesId adds a year.
export async function saveDirectorFeesAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await saveDirectorFees(ctx, {
      companyId,
      feesId: formText(formData, "feesId") ?? null,
      financialYearEnd: formText(formData, "financialYearEnd") ?? "",
      amountCents: dollarsToCents(formText(formData, "amount") ?? ""),
      currency: formText(formData, "currency") ?? "",
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
