"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError, ValidationError } from "@/lib/errors";
import { createCompany } from "@/server/companies/create-company";
import { mapAcraEntityType } from "@/lib/companies/map-acra-entity-type";

export type AddAsProspectState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

// Creates a prospect company from an ACRA entity, then opens it. The redirect stays outside the try block.
export async function addAcraAsProspectAction(
  _previous: AddAsProspectState,
  formData: FormData,
): Promise<AddAsProspectState> {
  let companyId: string;
  try {
    const ctx = await requireCtx();
    const company = await createCompany(ctx, {
      name: String(formData.get("name") ?? ""),
      uen: String(formData.get("uen") ?? ""),
      entityType: mapAcraEntityType(
        String(formData.get("entityType") ?? ""),
        String(formData.get("companyTypeDescription") ?? ""),
      ),
    });
    companyId = company.id;
  } catch (err) {
    if (err instanceof AppError) {
      return {
        ok: false,
        error: err.message,
        fieldErrors: err instanceof ValidationError ? err.fieldErrors : undefined,
      };
    }
    throw err;
  }
  revalidatePath("/companies");
  await setFlashMessage("prospect-added");
  redirect("/companies/" + companyId);
}
