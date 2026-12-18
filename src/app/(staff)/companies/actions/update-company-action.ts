"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateCompany } from "@/server/companies/update-company";
import { readFyeChange } from "../_lib/read-fye-change";
import { readFyeClearReason } from "../_lib/read-fye-clear-reason";
import type { CompanyActionState } from "../_lib/company-action-state";
import { echoFormValues } from "@/app/(staff)/_shared/echo-form-values";
import { readCompanyEditInput } from "../_lib/read-company-edit-input";
import { toCompanyActionState } from "../_lib/to-company-action-state";

// Saves a company's profile, registered address and (when the person changed it) first financial period in one service call
// (one transaction). The owner and paid-up capital are not on the edit page, so they are never sent and never change.
// Redirects to the company.
export async function updateCompanyAction(
  previous: CompanyActionState,
  formData: FormData,
): Promise<CompanyActionState> {
  const companyId = String(formData.get("companyId") ?? "");
  try {
    const ctx = await requireCtx();
    await updateCompany(
      ctx,
      { ...readCompanyEditInput(formData), companyId, fyeChange: readFyeChange(formData), fyeClearReason: readFyeClearReason(formData) },
      { requireFyeChoice: true },
    );
  } catch (err) {
    return { ...toCompanyActionState(err), values: echoFormValues(formData), attempt: (previous.attempt ?? 0) + 1 };
  }
  revalidatePath("/companies");
  revalidatePath(`/companies/${companyId}`);
  await setFlashMessage("company-saved");
  redirect(`/companies/${companyId}`);
}
