"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { addShareholder } from "@/server/companies/add-shareholder";
import type { ActionResult } from "../../../_shared/action-result";
import { formFlag } from "./form-flag";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Adds a shareholding. Share counts are whole numbers; the service stores them as BigInt.
export async function addShareholderAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await addShareholder(ctx, {
      companyId,
      name: formText(formData, "name"),
      shareholderType: formText(formData, "shareholderType"),
      isNominee: formFlag(formData, "isNominee"),
      contactId: formText(formData, "contactId"),
      identificationType: formText(formData, "identificationType"),
      idNumber: formText(formData, "idNumber"),
      nationality: formText(formData, "nationality"),
      address: formText(formData, "address"),
      shareClass: formText(formData, "shareClass"),
      numberOfShares: formText(formData, "numberOfShares"),
      percentageHeld: formText(formData, "percentageHeld"),
      allotmentDate: formText(formData, "allotmentDate"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
