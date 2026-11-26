"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { assignCompanyOwner } from "@/server/companies/assign-company-owner";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// The owner choice is a user id from the workspace member list, or blank for unassigned.
// The service refuses any id that is not a member of the workspace.
export async function assignCompanyOwnerAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  const choice = formText(formData, "owner") ?? null;
  try {
    const ctx = await requireCtx();
    await assignCompanyOwner(ctx, { companyId, ownerUserId: choice });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
