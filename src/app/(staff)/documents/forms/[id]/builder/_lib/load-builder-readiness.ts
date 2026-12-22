import type { Ctx } from "@/lib/ctx/types";
import { getForm } from "@/server/forms/get-form";
import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";
import { listPublishReadiness } from "@/server/forms/list-publish-readiness";
import type { Readiness } from "@/server/forms/readiness-types";

// The publish readiness of the stored form, as the builder side card shows it. Reads what is saved, so every save that
// revalidates the page refreshes it.
export async function loadBuilderReadiness(ctx: Ctx, formId: string): Promise<Readiness> {
  const form = await getForm(ctx, formId);
  // A question linked to a list is judged by the list's choices, as the publish check does.
  const fields = await resolvePresetOptions(ctx, form.fields);
  return listPublishReadiness({
    status: form.status,
    questions: fields.map((field) => ({
      id: field.id,
      label: field.label,
      key: field.key,
      type: field.type,
      inputType: field.inputType,
      options: field.options,
      condition: field.condition,
      validation: field.validation,
      isRequired: field.isRequired,
      isReadOnly: field.isReadOnly,
      optionPresetId: field.optionPresetId,
      hint: field.subtext,
      placeholder: field.placeholder,
    })),
    settings: form.settings,
  });
}
