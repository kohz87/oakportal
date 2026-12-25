"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeOfficerEnd } from "@/server/companies/remove-officer-end";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Takes back an officer's end date that is still to come.
export async function removeOfficerEndAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    await removeOfficerEnd(await requireCtx(), { companyId, officerId: formText(formData, "officerId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
