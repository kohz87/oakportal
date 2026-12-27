"use server";

import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { formText } from "@/app/(staff)/_shared/form-text";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { agreementFieldErrors } from "./agreement-field-errors";
import { batchBackHref } from "@/app/(staff)/money/agreements/_lib/batch-back-href";
import { formList } from "@/app/(staff)/money/agreements/_lib/form-list";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";

// Creates a draft agreement for the company, then opens it. Every chosen service covers the company and the related
// companies chosen; its fees come from the service's fee templates and are priced on the agreement page.
export async function createAgreementAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  const agreementDate = formText(formData, "agreementDate") ?? "";
  const related = formList(formData, "relatedCompanyIds");
  let agreementId: string;
  try {
    const ctx = await requireCtx();
    const created = await createAgreementDraft(ctx, {
      primaryCompanyId: companyId,
      relatedCompanyIds: related,
      templateId: formText(formData, "templateId") ?? "",
      agreementDate,
      effectiveDate: formText(formData, "effectiveDate") ?? null,
      termMonths: Number(formText(formData, "termMonths") ?? "not a number"),
      representativeOfficerIds: formList(formData, "representativeOfficerIds"),
      signerOfficerIds: formList(formData, "signerOfficerIds"),
      items: formList(formData, "serviceVariantIds").map((serviceVariantId, displayOrder) => ({
        serviceVariantId,
        entityCompanyIds: [companyId, ...related],
        startDate: agreementDate,
        endDate: null,
        fieldValues: {},
        displayOrder,
        feeLines: [],
      })),
    });
    agreementId = created.agreementId;
  } catch (err) {
    return agreementFieldErrors(mapActionError(err));
  }
  revalidatePath("/companies/" + companyId);
  await setFlashMessage("agreement-created");
  const back = batchBackHref(formText(formData, "back"));
  redirect("/money/agreements/" + agreementId + (back ? "?back=" + encodeURIComponent(back) : ""));
}
