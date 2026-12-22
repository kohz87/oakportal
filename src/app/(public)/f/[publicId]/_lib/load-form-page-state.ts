import { formatDate } from "@/lib/time/format-date";
import { newId } from "@/lib/ids/new-id";
import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { initialAnswers } from "@/server/forms/public/initial-answers";
import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import { formAccessState } from "@/server/forms/public/form-access-state";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { loadFormRow } from "@/server/forms/public/load-form-row";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { pageFieldErrors } from "@/server/forms/public/page-field-errors";
import { relaxRuleFields } from "@/server/forms/public/relax-rule-fields";
import { entryIdStamps } from "@/server/forms/public/entry-id-stamps";
import { entryIdMessages } from "@/server/forms/public/entry-id-messages";
import { clearedIdMessage } from "@/server/forms/public/cleared-id-message";
import { entryIdStates } from "@/server/forms/public/entry-id-states";
import { withDynamicOptions } from "@/server/forms/public/with-dynamic-options";
import { storedIdState } from "@/server/forms/public/stored-id-state";
import { parseBadKeys } from "@/server/forms/public/parse-bad-keys";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { loadFormFrame } from "./load-form-frame";
import { answersWithUnvisitedDefaults } from "@/server/forms/public/answers-with-unvisited-defaults";
import { buildFormPageView } from "./build-form-page-view";
import { showsResumeCard } from "./shows-resume-card";
import { loadReceiptView } from "@/server/forms/public/receipt/load-receipt-view";
import { receiptText } from "@/server/forms/public/receipt/receipt-text";
import { loadPageDraft } from "./load-page-draft";
import { withKeptNameChecks } from "@/server/forms/name-check/with-kept-name-checks";
import { loadPageLink } from "./load-page-link";
import type { FormPageState } from "./form-page-state";

export interface FormPageInput {
  workspaceId: string;
  formId: string;
  draft: string | null;
  link: string | null;
  done: boolean;
  /** The receipt token from the address, when the page follows a submit. */
  receipt?: string | null;
  msg: FormNoticeCode | null;
  /** The wrong-question keys from the query (only used after a failed submit); checked against the form's own keys here. */
  bad?: string | undefined;
  /** The key of the page break that starts the page to show (?page=); the first page when missing or not a page of this form. */
  page?: string | null;
  /** Show the review step (?review=1) when the form has one. */
  review?: boolean;
  /** The address came from Continue or Back (?step=1): no "welcome back" notice. */
  stepped?: boolean;
  /** The draft token came from this browser's own cookie, not from a link: an old one is ignored without a notice. */
  draftFromCookie?: boolean;
}

// Decides what the public page shows: hidden (404), closed, thank-you, an invalid personal link, or the form itself
// (with a saved draft filled in when one is resumed). Unpublished forms never reach the form view.
export async function loadFormPageState(input: FormPageInput): Promise<FormPageState> {
  const ctx = makeFormPublicCtx(input.workspaceId, input.formId);
  const row = await loadFormRow(ctx, input.formId);
  if (!row) return { kind: "hidden" };
  const settings = readFormSettings(row.settings);
  const access = formAccessState({ status: row.status, deleted: row.deletedAt !== null, settings }, new Date());
  if (access === "hidden") return { kind: "hidden" };
  // The logo and footer choice is the form's own on every page of it (the form, the thank-you and the closed page).
  const frame = await loadFormFrame(ctx, input.workspaceId, settings);
  if (input.done) {
    const receipt = await loadReceiptView({
      workspaceId: input.workspaceId,
      formId: input.formId,
      publicId: row.publicId,
      token: input.receipt ?? null,
      showActions: settings.completion.showPdfActions,
      nowMs: Date.now(),
    });
    const words = receiptText(settings.completion, { formTitle: row.title, reference: receipt?.reference ?? null });
    const copyNotice = input.msg === "copy-sent" || input.msg === "copy-failed" || input.msg === "copy-limit" ? input.msg : null;
    return { kind: "thanks", title: row.title, frame, ...words, receipt, notice: copyNotice, expired: receipt === null && Boolean(input.receipt) };
  }
  if (access === "closed") return { kind: "closed", title: row.title, frame };
  const link = await loadPageLink(ctx, input.formId, input.link);
  if (!link.valid) return { kind: "link-invalid", title: row.title };
  const allFields = await loadFormFields(ctx, input.formId);
  const found = await loadPageDraft(ctx, input.formId, input.draft);
  // A draft this browser carries belongs to the link it was started from: another person's link, or the plain link after a
  // personal one, never opens it (nothing is shown of another respondent's answers).
  const foreign = input.draftFromCookie === true && found.loaded !== null && found.loaded.contactLinkId !== link.linkId;
  const draft = foreign ? { token: null, loaded: null, expired: false, storedFiles: [] } satisfies typeof found : found;
  // Every question goes to the page: its rules run there as the person answers. One with a rule is never browser-required.
  const draftAnswers = draft.loaded?.answers ?? {};
  const fields = await withKeptNameChecks(ctx, withDynamicOptions(relaxRuleFields(allFields), draftAnswers), draft.loaded?.draftId ?? null);
  const draftToken = draft.loaded ? draft.token : null;
  // "Welcome back" is for a resumed saved draft, not for the next page of a form being filled in.
  const quiet = input.stepped === true || input.draftFromCookie === true;
  const resumedSaved = draft.loaded !== null && !draft.loaded.carryOnly && !input.page && !input.review && !quiet;
  const staleLink = draft.expired && !input.draftFromCookie;
  const notice: FormNoticeCode | null = input.msg ?? (staleLink ? "draft-expired" : resumedSaved ? "resumed" : null);
  const idState = storedIdState(allFields, draft.loaded?.answers ?? {});
  // After a submit every question is checked; after a save or upload only the questions named in bad are marked.
  const savedInvalid = input.msg === "saved-invalid" || input.msg === "uploaded-invalid";
  const invalidErrors =
    (input.msg === "invalid" || savedInvalid) && draft.loaded
      ? pageFieldErrors(allFields, draft.loaded.answers, draft.storedFiles.map((file) => file.fieldKey), parseBadKeys(input.bad, allFields.map((field) => field.key)), savedInvalid)
      : {};
  // The link card shows straight after saving, and again after a try at emailing it.
  const showResume = showsResumeCard(input.msg);
  // A wrong ID that was cleared stays marked on a plain resume link too (the marker lives on the draft).
  const fieldErrors: Record<string, string> = { ...invalidErrors };
  for (const key of idState.clearedIdKeys) {
    // Why it was refused beats what the validator can say about a blank box ("required").
    const reason = clearedIdMessage(draftAnswers[key]);
    if (reason) fieldErrors[key] = reason;
    else fieldErrors[key] ??= "Enter your ID number again.";
  }
  // A refused ID number inside a section says why, beside that person's own box (after Continue the validator can only say "required").
  Object.assign(fieldErrors, entryIdMessages(allFields, draftAnswers));
  // A fresh page starts with each question's default (a date, a typed default, the preselected choices); a resumed draft keeps what
  // was saved, and gets the defaults of the questions its pages have not shown yet.
  const today = singaporeDayKey(new Date());
  const defaults = initialAnswers(fields, null, today);
  const answers = draft.loaded ? answersWithUnvisitedDefaults(initialAnswers(fields, draft.loaded.answers, today), defaults, draft.loaded.seenKeys) : defaults;
  // A form with more than one page, or a review step, shows one page at a time; a one page form is shown whole, as before.
  const view = buildFormPageView({
    fields,
    answers: draft.loaded?.answers ?? answers,
    storedFiles: draft.storedFiles,
    settings,
    publicId: row.publicId,
    draftToken,
    linkToken: link.token,
    pageParam: input.page ?? null,
    review: input.review ?? false,
    fieldErrors,
  });
  return {
    kind: "form",
    form: {
      publicId: row.publicId,
      title: row.title,
      description: row.description,
      canSave: settings.saveAndContinue,
      fields: view.fields,
      answers,
      storedFiles: draft.storedFiles,
      draftToken,
      linkToken: link.token,
      submitToken: newId(),
      notice,
      fieldErrors: view.fieldErrors,
      submitLabel: settings.completion.submitLabel ?? undefined,
      paging: view.paging,
      reviewSections: view.reviewSections,
      frame,
      storedIdKeys: idState.storedIdKeys,
      restartHref: input.draftFromCookie === true && draft.loaded ? "/f/" + row.publicId + "/restart" + (link.token ? "?link=" + encodeURIComponent(link.token) : "") : null,
      entryIdState: entryIdStates(allFields, draftAnswers),
      entryIdStamps: entryIdStamps(allFields, draftAnswers),
      resumeUrl: showResume && draftToken ? buildFormPublicUrl(row.publicId, { kind: "draft", value: draftToken }) : null,
      resumeExpiresText: showResume && draft.loaded ? formatDate(draft.loaded.expiresAt) : null,
    },
  };
}
