import type { Ctx } from "@/lib/ctx/types";
import type { PublicFormPageForm } from "@/app/(public)/f/[publicId]/_lib/form-page-state";
import { formatFormOptionProblems } from "@/server/forms/format-form-option-problems";
import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";
import { getForm } from "@/server/forms/get-form";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { initialAnswers } from "@/server/forms/public/initial-answers";
import { hasUnsupportedCondition } from "@/server/forms/has-unsupported-condition";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { relaxRuleFields } from "@/server/forms/public/relax-rule-fields";
import { describeFieldRule } from "@/server/forms/rules/describe-field-rule";

// The form as the public page would show it with no draft and no personal link, for any status (a draft or
// unpublished form is previewable by staff). It needs forms read, reads nothing but the form and its questions, and
// writes nothing. Every question is shown, each with its rule in plain words, because nothing is answered here for the rules to
// act on. Questions with a rule Oakportal cannot check are marked and counted, and choice problems are listed in plain words.
export async function loadFormPreview(ctx: Ctx, formId: string): Promise<{ form: PublicFormPageForm; reviewStep: boolean; status: string; unsupportedConditionCount: number; optionProblemLines: string[] }> {
  const loaded = await getForm(ctx, formId);
  // The builder reads the stored questions; the preview shows a linked question with its list's choices.
  const row = { ...loaded, fields: await resolvePresetOptions(ctx, loaded.fields) };
  const allFields = await loadFormFields(makeFormPublicCtx(ctx.workspaceId, row.id), row.id);
  const keys = new Set(row.fields.map((field) => field.key));
  const unsupported = new Set(row.fields.filter((field) => hasUnsupportedCondition(field.condition, keys)).map((field) => field.id));
  const notes = new Map(row.fields.map((field) => [field.id, describeFieldRule(field.condition, row.fields)]));
  return {
    reviewStep: readFormSettings(row.settings).completion.reviewStep,
    status: row.status,
    unsupportedConditionCount: unsupported.size,
    optionProblemLines: formatFormOptionProblems(row.fields),
    form: {
      publicId: row.publicId,
      title: row.title,
      description: row.description,
      canSave: readFormSettings(row.settings).saveAndContinue,
      frame: { logo: readFormSettings(row.settings).hideLogo ? "none" : "product", showFooter: true, firmName: "" },
      submitLabel: readFormSettings(row.settings).completion.submitLabel ?? undefined,
      fields: relaxRuleFields(allFields).map((field) => ({ ...field, ruleSummary: notes.get(field.id) ?? null, conditionUnsupported: unsupported.has(field.id) })),
      answers: initialAnswers(allFields, null, singaporeDayKey(new Date())),
      storedFiles: [],
      draftToken: null,
      linkToken: null,
      submitToken: "preview",
      notice: null,
      fieldErrors: {},
      resumeUrl: null,
      resumeExpiresText: null,
      storedIdKeys: [],
    },
  };
}
