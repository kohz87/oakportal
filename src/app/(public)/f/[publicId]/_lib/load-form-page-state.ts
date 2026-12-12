import { newId } from "@/lib/ids/new-id";
import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import { defaultChoiceAnswers } from "@/server/forms/public/default-choice-answers";
import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import { formAccessState } from "@/server/forms/public/form-access-state";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { loadFormRow } from "@/server/forms/public/load-form-row";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { omitIdNumberAnswers } from "@/server/forms/public/omit-id-number-answers";
import { pageFieldErrors } from "@/server/forms/public/page-field-errors";
import { relaxRuleFields } from "@/server/forms/public/relax-rule-fields";
import { storedIdState } from "@/server/forms/public/stored-id-state";
import { parseBadKeys } from "@/server/forms/public/parse-bad-keys";
import { parseFormSettings } from "@/server/forms/public/form-settings";
import { loadPageDraft } from "./load-page-draft";
import { loadPageLink } from "./load-page-link";
import type { FormPageState } from "./form-page-state";

export interface FormPageInput {
  workspaceId: string;
  formId: string;
  draft: string | null;
  link: string | null;
  done: boolean;
  msg: FormNoticeCode | null;
  /** The wrong-question keys from the query (only used after a failed submit); checked against the form's own keys here. */
  bad?: string | undefined;
}

// Decides what the public page shows: hidden (404), closed, thank-you, an invalid personal link, or the form itself
// (with a saved draft filled in when one is resumed). Unpublished forms never reach the form view.
export async function loadFormPageState(input: FormPageInput): Promise<FormPageState> {
  const ctx = makeFormPublicCtx(input.workspaceId, input.formId);
  const row = await loadFormRow(ctx, input.formId);
  if (!row) return { kind: "hidden" };
  const settings = parseFormSettings(row.settings);
  const access = formAccessState({ status: row.status, deleted: row.deletedAt !== null, settings }, new Date());
  if (access === "hidden") return { kind: "hidden" };
  if (input.done) return { kind: "thanks", title: row.title };
  if (access === "closed") return { kind: "closed", title: row.title };
  const link = await loadPageLink(ctx, input.formId, input.link);
  if (!link.valid) return { kind: "link-invalid", title: row.title };
  const allFields = await loadFormFields(ctx, input.formId);
  const draft = await loadPageDraft(ctx, input.formId, input.draft);
  // Every question goes to the page: its rules run there as the person answers. One with a rule is never browser-required.
  const fields = relaxRuleFields(allFields);
  const draftToken = draft.loaded ? draft.token : null;
  const notice: FormNoticeCode | null =
    input.msg ?? (draft.expired ? "draft-expired" : draft.loaded ? "resumed" : null);
  const idState = storedIdState(allFields, draft.loaded?.answers ?? {});
  // After a submit every question is checked; after a save or upload only the questions named in bad are marked.
  const savedInvalid = input.msg === "saved-invalid" || input.msg === "uploaded-invalid";
  const invalidErrors =
    (input.msg === "invalid" || savedInvalid) && draft.loaded
      ? pageFieldErrors(allFields, draft.loaded.answers, draft.storedFiles.map((file) => file.fieldKey), parseBadKeys(input.bad, allFields.map((field) => field.key)), savedInvalid)
      : {};
  // A wrong ID that was cleared stays marked on a plain resume link too (the marker lives on the draft).
  const fieldErrors: Record<string, string> = { ...invalidErrors };
  for (const key of idState.clearedIdKeys) fieldErrors[key] ??= "Enter your ID number again.";
  return {
    kind: "form",
    form: {
      publicId: row.publicId,
      title: row.title,
      description: row.description,
      canSave: settings.saveAndContinue,
      fields,
      answers: draft.loaded ? omitIdNumberAnswers(fields, draft.loaded.answers) : defaultChoiceAnswers(fields),
      storedFiles: draft.storedFiles,
      draftToken,
      linkToken: link.token,
      submitToken: newId(),
      notice,
      fieldErrors,
      storedIdKeys: idState.storedIdKeys,
      resumeUrl: (input.msg === "saved" || savedInvalid) && draftToken ? buildFormPublicUrl(row.publicId, { kind: "draft", value: draftToken }) : null,
    },
  };
}
