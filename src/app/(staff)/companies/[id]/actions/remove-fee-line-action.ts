"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeFeeLine } from "@/server/billing/fee-lines/remove-fee-line";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateCompany } from "./revalidate-company";

// Removes a fee line of the company with a reason. Open occurrences are cancelled.
export async function removeFeeLineAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await removeFeeLine(ctx, { id: formText(formData, "id") ?? "", reason: readFormText(formData, "reason") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
