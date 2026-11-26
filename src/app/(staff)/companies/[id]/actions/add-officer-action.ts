"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { addOfficer } from "@/server/companies/add-officer";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Adds an officer. A typed ID number is encrypted by the service; only its last four digits are shown afterwards.
export async function addOfficerAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await addOfficer(ctx, {
      companyId,
      role: formText(formData, "role"),
      name: formText(formData, "name"),
      contactId: formText(formData, "contactId"),
      identificationType: formText(formData, "identificationType"),
      idNumber: formText(formData, "idNumber"),
      nationality: formText(formData, "nationality"),
      address: formText(formData, "address"),
      appointmentDate: formText(formData, "appointmentDate"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
