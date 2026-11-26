"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { endOfficer } from "@/server/companies/end-officer";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Ends an officer's appointment on a cessation date.
export async function endOfficerAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await endOfficer(ctx, {
      companyId,
      officerId: formText(formData, "officerId"),
      cessationDate: formText(formData, "cessationDate"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
