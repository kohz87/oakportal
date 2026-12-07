"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createCompany } from "@/server/companies/create-company";
import type { CompanyActionState } from "../_lib/company-action-state";
import { compactPartyValues } from "../_lib/compact-party-values";
import { echoFormValues } from "@/app/(staff)/_shared/echo-form-values";
import { PARTY_KINDS } from "../_lib/party-fields";
import { readCompanyPartyInput } from "../_lib/read-company-party-input";
import { readCompanyFormInput } from "../_lib/read-company-form-input";
import { toCompanyActionState } from "../_lib/to-company-action-state";

// Creates a company from the new-company form and opens it. Errors come back to the form.
export async function createCompanyAction(
  previous: CompanyActionState,
  formData: FormData,
): Promise<CompanyActionState> {
  let companyId: string;
  try {
    const ctx = await requireCtx();
    const input = { ...readCompanyFormInput(formData), ...readCompanyPartyInput(formData) };
    const row = await createCompany(ctx, input);
    companyId = row.id;
  } catch (err) {
    // The party rows are echoed compacted so their error keys line up with the rows shown again.
    const typed = Object.fromEntries(
      Object.entries(echoFormValues(formData)).filter(([key]) => !PARTY_KINDS.some((kind) => key.startsWith(kind + "."))),
    );
    return {
      ...toCompanyActionState(err),
      values: { ...typed, ...compactPartyValues(formData) },
      attempt: (previous.attempt ?? 0) + 1,
    };
  }
  revalidatePath("/companies");
  await setFlashMessage("company-created");
  redirect(`/companies/${companyId}`);
}
