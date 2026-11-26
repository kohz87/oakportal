import type { Ctx } from "../../../src/lib/ctx/types";
import { makeClientLinkCtx } from "../../../src/lib/ctx/client-link-ctx";
import { addFormField } from "../../../src/server/forms/add-form-field";
import { createForm } from "../../../src/server/forms/create-form";
import { publishForm } from "../../../src/server/forms/publish-form";
import { saveFormDraft } from "../../../src/server/forms/save-form-draft";
import { setFieldMapping } from "../../../src/server/forms/set-field-mapping";
import { submitFormAnswers } from "../../../src/server/forms/submit-form-answers";
import { updateFormField } from "../../../src/server/forms/update-form-field";
import { DIRECTOR_DRAFT, DIRECTOR_RESPONSE } from "./seed-forms-data";

// "Director details update": one finished response and one saved draft, so both screens have data.
export async function seedDirectorUpdate(ctx: Ctx): Promise<void> {
  const form = await createForm(ctx, { title: "Director details update", description: "Tell us about a change in directors.", tags: ["corp sec"] });
  await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Company UEN", isRequired: true });
  const name = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Director full name", isRequired: true });
  const nric = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "NRIC or passport number", isRequired: true });
  const role = await addFormField(ctx, { formId: form.id, type: "SINGLE_CHOICE", label: "Role", isRequired: true });
  await addFormField(ctx, { formId: form.id, type: "FILE_UPLOAD", label: "Supporting document" });
  await updateFormField(ctx, { formId: form.id, fieldId: role.id, choices: ["Director", "Alternate director", "Managing director"] });
  await setFieldMapping(ctx, { formId: form.id, fieldId: name.id, mapTo: "contact.fullName" });
  await setFieldMapping(ctx, { formId: form.id, fieldId: nric.id, mapTo: "contact.idNumber" });
  await publishForm(ctx, form.id);
  const link = makeClientLinkCtx(ctx.workspaceId, "Client response", form.id);
  await submitFormAnswers(link, {
    formId: form.id,
    answers: { company_uen: DIRECTOR_RESPONSE.uen, director_full_name: DIRECTOR_RESPONSE.name, nric_or_passport_number: DIRECTOR_RESPONSE.nric, role: DIRECTOR_RESPONSE.role },
  });
  await saveFormDraft(link, {
    formId: form.id,
    answers: { company_uen: DIRECTOR_DRAFT.uen, director_full_name: DIRECTOR_DRAFT.name, email: DIRECTOR_DRAFT.email },
  });
}
