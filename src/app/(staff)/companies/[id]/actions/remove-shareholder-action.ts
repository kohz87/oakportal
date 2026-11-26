"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeShareholder } from "@/server/companies/remove-shareholder";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Removes a shareholding. The audit entry keeps the removed row.
export async function removeShareholderAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await removeShareholder(ctx, { companyId, shareholderId: formText(formData, "shareholderId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
