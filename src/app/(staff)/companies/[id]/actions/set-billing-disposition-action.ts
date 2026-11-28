"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setBillingDisposition } from "@/server/billing/fee-lines/set-billing-disposition";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateCompany } from "./revalidate-company";

// Marks a service "Billing not required" (reason needed) or reviews its billing again. Needs billing:update.
export async function setBillingDispositionAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  const disposition = formText(formData, "disposition") === "NOT_REQUIRED" ? "NOT_REQUIRED" : "REVIEW_AGAIN";
  try {
    const ctx = await requireCtx();
    const clientServiceId = formText(formData, "clientServiceId") ?? "";
    await setBillingDisposition(ctx, disposition === "NOT_REQUIRED"
      ? { clientServiceId, disposition, reason: readFormText(formData, "reason") }
      : { clientServiceId, disposition });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
