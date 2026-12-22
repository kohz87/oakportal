import type { Ctx } from "@/lib/ctx/types";
import { pruneHiddenAnswers } from "../rules/prune-hidden-answers";
import type { FormNoticeCode } from "./form-notice-code";
import { answersForRules } from "./answers-for-rules";
import { loadDraftUploads } from "./load-draft-uploads";
import { loadFormDraft } from "./load-form-draft";
import { pageFieldErrors } from "./page-field-errors";
import { findPageOfField } from "./pages/find-page-of-field";
import { firstStopPage } from "./pages/first-stop-page";
import { hiddenForStops } from "./pages/hidden-for-stops";
import { planFormPages } from "./pages/plan-form-pages";
import type { PublicFormField } from "./public-form-view";

// The page a person should see again after a post that did not go through: the earliest page that holds a wrong question, the page of
// the stop block that refused them, else the page they were on. Null for a form with one page (no page in the address).
export async function pageOfFailedPost(
  ctx: Ctx,
  input: { draftId: string; formId: string; fields: readonly PublicFormField[]; bad: readonly string[]; notice: FormNoticeCode; postedPage: string | null },
): Promise<string | null> {
  const draft = await loadFormDraft(ctx, input.draftId, input.formId);
  const uploads = await loadDraftUploads(ctx, input.draftId);
  const ruleAnswers = answersForRules(input.fields, draft?.answers ?? {}, uploads.map((upload) => upload.fieldKey));
  const { hidden, answers: shownAnswers } = pruneHiddenAnswers(input.fields, ruleAnswers);
  const pages = planFormPages(input.fields, hidden);
  if (pages.length <= 1) return null;
  if (input.notice === "stopped") {
    const stop = firstStopPage(pages, hiddenForStops(input.fields, shownAnswers, hidden));
    if (stop !== -1) return pages[stop].key;
  }
  // After a submit every question was checked, so the first wrong one may be on any page; after a save only the marked ones count.
  let wrongKeys: readonly string[] = input.bad;
  if (input.notice === "invalid" && draft) {
    const fileKeys = uploads.map((upload) => upload.fieldKey);
    wrongKeys = Object.keys(pageFieldErrors(input.fields, draft.answers, fileKeys, input.bad));
  }
  const wrong = wrongKeys.map((key) => findPageOfField(pages, key)).filter((index): index is number => index !== null);
  if (wrong.length > 0) return pages[Math.min(...wrong)].key;
  return input.postedPage;
}
