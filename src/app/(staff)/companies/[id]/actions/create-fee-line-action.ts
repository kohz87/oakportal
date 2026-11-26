"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createFeeLine } from "@/server/billing/fee-lines/create-fee-line";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFeeLineForm } from "../_components/fee-lines/read-fee-line-form";
import { revalidateCompany } from "./revalidate-company";

// Adds a fee line to a client service of the company.
export async function createFeeLineAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await createFeeLine(ctx, { clientServiceId: formText(formData, "clientServiceId") ?? "", ...readFeeLineForm(formData) });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
