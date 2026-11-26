"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { updateFeeLine } from "@/server/billing/fee-lines/update-fee-line";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFeeLineForm } from "../_components/fee-lines/read-fee-line-form";
import { revalidateCompany } from "./revalidate-company";

// Changes a fee line of the company. Open occurrences pick up the change on the next generation run.
export async function updateFeeLineAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await updateFeeLine(ctx, { id: formText(formData, "id") ?? "", ...readFeeLineForm(formData) });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
