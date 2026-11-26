import type { FormFieldType } from "../../../src/generated/prisma/enums";
import type { Ctx } from "../../../src/lib/ctx/types";
import { makeClientLinkCtx } from "../../../src/lib/ctx/client-link-ctx";
import { addFormField } from "../../../src/server/forms/add-form-field";
import { createForm } from "../../../src/server/forms/create-form";
import { publishForm } from "../../../src/server/forms/publish-form";
import { setFieldMapping } from "../../../src/server/forms/set-field-mapping";
import { setFieldOptionPreset } from "../../../src/server/forms/set-field-option-preset";
import { submitFormAnswers } from "../../../src/server/forms/submit-form-answers";
import { updateFormField } from "../../../src/server/forms/update-form-field";
import { ONBOARDING_RESPONSES } from "./seed-forms-data";

// "Client onboarding": a published KYC-style form with mapped answers and two responses that sit in intake.
export async function seedClientOnboarding(ctx: Ctx, nationalityPresetId: string): Promise<void> {
  const form = await createForm(ctx, { title: "Client onboarding", description: "Collects company and director details before we start work.", tags: ["kyc", "onboarding"] });
  const add = (type: FormFieldType, label: string, isRequired = false) =>
    addFormField(ctx, { formId: form.id, type, label, isRequired });
  const company = await add("SHORT_TEXT", "Company name", true);
  await add("SHORT_TEXT", "Company UEN");
  const fullName = await add("SHORT_TEXT", "Full name", true);
  const nric = await add("SHORT_TEXT", "NRIC, FIN or passport number", true);
  const nationality = await add("DROPDOWN", "Nationality");
  await add("SHORT_TEXT", "Email");
  const address = await add("LONG_TEXT", "Residential address");
  await add("FILE_UPLOAD", "Passport or NRIC image");
  const pep = await add("SINGLE_CHOICE", "Are you a politically exposed person?", true);
  const pepDetails = await add("LONG_TEXT", "PEP details");
  await add("SIGNATURE", "Signature", true);
  await setFieldMapping(ctx, { formId: form.id, fieldId: company.id, mapTo: "company.name" });
  await setFieldMapping(ctx, { formId: form.id, fieldId: nric.id, mapTo: "contact.idNumber" });
  await setFieldMapping(ctx, { formId: form.id, fieldId: fullName.id, mapTo: "contact.fullName" });
  await setFieldMapping(ctx, { formId: form.id, fieldId: nationality.id, mapTo: "contact.nationality" });
  await setFieldMapping(ctx, { formId: form.id, fieldId: address.id, mapTo: "contact.fullAddress" });
  await setFieldOptionPreset(ctx, { formId: form.id, fieldId: nationality.id, presetId: nationalityPresetId });
  await updateFormField(ctx, { formId: form.id, fieldId: pep.id, choices: ["Yes", "No"] });
  await updateFormField(ctx, { formId: form.id, fieldId: pepDetails.id, condition: { fieldKey: pep.key, equals: "Yes" } });
  await publishForm(ctx, form.id);
  for (const response of ONBOARDING_RESPONSES) {
    const answers: Record<string, unknown> = {
      company_name: response.company,
      full_name: response.name,
      nric_fin_or_passport_number: response.nric,
      nationality: response.nationality,
      email: response.email,
      residential_address: response.address,
      are_you_a_politically_exposed_person: response.pep,
      signature: response.name,
    };
    await submitFormAnswers(makeClientLinkCtx(ctx.workspaceId, "Client response", form.id), { formId: form.id, answers });
  }
}
