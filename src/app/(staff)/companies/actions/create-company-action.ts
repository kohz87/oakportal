"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createCompany } from "@/server/companies/create-company";
import type { CompanyActionState } from "../_lib/company-action-state";
import { echoFormValues } from "../_lib/echo-form-values";
import { readCompanyFormInput } from "../_lib/read-company-form-input";
import { toCompanyActionState } from "../_lib/to-company-action-state";

// Creates a company from the new-company form and opens it. Errors come back to the form.
export async function createCompanyAction(
  _previous: CompanyActionState,
  formData: FormData,
): Promise<CompanyActionState> {
  let companyId: string;
  try {
    const ctx = await requireCtx();
    const input = readCompanyFormInput(formData);
    const row = await createCompany(ctx, input);
    companyId = row.id;
  } catch (err) {
    return { ...toCompanyActionState(err), values: echoFormValues(formData) };
  }
  revalidatePath("/companies");
  redirect(`/companies/${companyId}`);
}
