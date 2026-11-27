import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import { formAccessState } from "@/server/forms/public/form-access-state";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { loadFormRow } from "@/server/forms/public/load-form-row";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { omitIdNumberAnswers } from "@/server/forms/public/omit-id-number-answers";
import { pageFieldErrors } from "@/server/forms/public/page-field-errors";
import { visiblePageFields } from "@/server/forms/public/visible-page-fields";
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
  const fields = visiblePageFields(allFields, draft.loaded?.answers ?? {});
  const draftToken = draft.loaded ? draft.token : null;
  const notice: FormNoticeCode | null =
    input.msg ?? (draft.expired ? "draft-expired" : draft.loaded ? "resumed" : null);
  const fieldErrors =
    input.msg === "invalid" && draft.loaded
      ? pageFieldErrors(allFields, draft.loaded.answers, draft.storedFiles.map((file) => file.fieldKey))
      : {};
  return {
    kind: "form",
    form: {
      publicId: row.publicId,
      title: row.title,
      description: row.description,
      canSave: settings.saveAndContinue,
      fields,
      answers: draft.loaded ? omitIdNumberAnswers(fields, draft.loaded.answers) : {},
      storedFiles: draft.storedFiles,
      draftToken,
      linkToken: link.token,
      notice,
      fieldErrors,
      resumeUrl: input.msg === "saved" && draftToken ? buildFormPublicUrl(row.publicId, { kind: "draft", value: draftToken }) : null,
    },
  };
}
