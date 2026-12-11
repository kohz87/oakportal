import type { Ctx } from "@/lib/ctx/types";
import type { PublicFormPageForm } from "@/app/(public)/f/[publicId]/_lib/form-page-state";
import { getForm } from "@/server/forms/get-form";
import { hasUnsupportedCondition } from "@/server/forms/has-unsupported-condition";
import { parseFormSettings } from "@/server/forms/public/form-settings";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { visiblePageFields } from "@/server/forms/public/visible-page-fields";

// The form as the public page would show it with no draft and no personal link, for any status (a draft or
// unpublished form is previewable by staff). It needs forms read, reads nothing but the form and its questions, and
// writes nothing. Questions with a condition Oakportal cannot apply are marked and counted.
export async function loadFormPreview(ctx: Ctx, formId: string): Promise<{ form: PublicFormPageForm; status: string; unsupportedConditionCount: number }> {
  const row = await getForm(ctx, formId);
  const allFields = await loadFormFields(makeFormPublicCtx(ctx.workspaceId, row.id), row.id);
  const unsupported = new Set(row.fields.filter((field) => hasUnsupportedCondition(field.condition)).map((field) => field.id));
  return {
    status: row.status,
    unsupportedConditionCount: unsupported.size,
    form: {
      publicId: row.publicId,
      title: row.title,
      description: row.description,
      canSave: parseFormSettings(row.settings).saveAndContinue,
      fields: visiblePageFields(allFields, {}).map((field) => (unsupported.has(field.id) ? { ...field, conditionUnsupported: true } : field)),
      answers: {},
      storedFiles: [],
      draftToken: null,
      linkToken: null,
      submitToken: "preview",
      notice: null,
      fieldErrors: {},
      resumeUrl: null,
      storedIdKeys: [],
    },
  };
}
