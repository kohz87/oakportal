"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";
import { changeCompanyName } from "@/server/companies/change-company-name";

// Records a new company name and keeps the old one as a former name from the effective date. One service call, one audit entry.
export async function renameCompanyAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = readFormText(formData, "companyId");
  try {
    const ctx = await requireCtx();
    await changeCompanyName(ctx, {
      companyId,
      newName: readFormText(formData, "newName"),
      effectiveDate: readFormText(formData, "effectiveDate"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/companies");
  revalidatePath(`/companies/${companyId}`);
  revalidatePath(`/companies/${companyId}/edit`);
  return { ok: true };
}
