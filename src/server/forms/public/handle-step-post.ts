import type { Ctx } from "@/lib/ctx/types";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { loadDraftUploads } from "./load-draft-uploads";
import { loadFormDraft } from "./load-form-draft";
import { loadFormRow } from "./load-form-row";
import { answersFromFormData } from "./answers-from-form-data";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath, type FormPagePathOptions } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import { keepAnswersOnDraft } from "./keep-answers-on-draft";
import { loadFormFields } from "./load-form-fields";
import { neighbourPage } from "./pages/neighbour-page";
import { pickCurrentPage } from "./pages/pick-current-page";
import { planFormPages } from "./pages/plan-form-pages";
import { readPostScope } from "./pages/read-post-scope";
import { firstStopPage } from "./pages/first-stop-page";
import { hiddenForStops } from "./pages/hidden-for-stops";
import { pageFieldErrors } from "./page-field-errors";
import { droppedIdKeys } from "./dropped-id-keys";
import { pageProblemKeys } from "./page-problem-keys";
import { keptFileCounts } from "./kept-file-counts";
import { readAttachedUploads } from "./read-attached-uploads";
import { answersForRules } from "./answers-for-rules";
import { applyNameCheckHold } from "@/server/forms/name-check/apply-name-check-hold";
import { pruneHiddenAnswers } from "../rules/prune-hidden-answers";

// Continue and Back on a paged form. Back saves what is on the page and goes back, with no checks. Continue checks the
// questions on the page, refuses while a stop block shows, and goes to the next visible page (or the review step, or
// the form's own last page, which then offers Submit). Every save is a carry draft: it keeps the answers of the other pages and sends no mail.
export async function handleStepPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fields = await loadFormFields(ctx, target.formId);
  const scope = readPostScope(form, fields);
  const link = formString(form, "link");
  const failed = formPagePath(target.publicId, { draft: draftTokenFromForm(form), link, msg: "failed", page: (formString(form, "page") ?? "").slice(0, 200) || null });
  if (scope.kind !== "page") return failed;
  const go = formString(form, "go") === "back" ? "back" : "next";
  const answers = answersFromFormData(form, scope.fields);
  const { uploads, rejected } = await readAttachedUploads(form, scope.fields, null, await keptFileCounts(ctx, form, target));
  const contactLinkId = await contactLinkIdFromForm(form, target);
  const kept = await keepAnswersOnDraft(ctx, form, target, {
    answers, fields, uploads, contactLinkId, notice: "invalid", rejectedKeys: rejected, onlyKeys: scope.keys, carryOnly: true,
  });
  if (!kept) return failed;
  const draft = await loadFormDraft(ctx, kept.draftId, target.formId);
  const draftAnswers = draft?.answers ?? {};
  const row = await loadFormRow(ctx, target.formId);
  const settings = readFormSettings(row?.settings);
  const fileKeys = (await loadDraftUploads(ctx, kept.draftId)).map((upload) => upload.fieldKey);
  const ruleAnswers = answersForRules(fields, draftAnswers, fileKeys);
  const { hidden, answers: shownAnswers } = pruneHiddenAnswers(fields, ruleAnswers);
  const pages = planFormPages(fields, hidden);
  const stop = firstStopPage(pages, hiddenForStops(fields, shownAnswers, hidden));
  const here = pickCurrentPage(pages, scope.pageKey, -1);
  const current = pages[here];
  // The page to show next. page: the key of the page break (null is the first page); review: open the review step.
  const pathTo = (page: string | null, extra: Omit<FormPagePathOptions, "draft" | "link"> = {}) => {
    const options = { draft: kept.token, link, stepped: true, ...extra, page: page ?? undefined };
    return formPagePath(target.publicId, options);
  };
  if (!current) return failed;
  if (go === "back") {
    const back = neighbourPage(pages, here, "back");
    return pathTo(back === null ? current.key : pages[back].key);
  }
  const pageKeys = new Set(current.fields.filter((field) => !hidden.has(field.key)).map((field) => field.key));
  const errors = pageFieldErrors(fields, draftAnswers, fileKeys, kept.bad);
  const bad = pageProblemKeys(errors, fields, draftAnswers, pageKeys);
  // Only IDs dropped for an out-of-date page hold the person back: a plain notice, once (the redrawn page may leave an optional one blank).
  const droppedOnly = bad.length > 0 && bad.every((key) => droppedIdKeys(draftAnswers, [key]).has(key) && !Object.keys(errors).some((name) => name.split("#")[0] === key));
  if (bad.length > 0) return pathTo(current.key, { msg: droppedOnly ? "ids-dropped" : "invalid", bad });
  if (stop !== -1 && here >= stop) return pathTo(current.key, { msg: "stopped" });
  // A company name not yet seen checked brings the page back once, with the result beside it. The next press goes on.
  const unseen = await applyNameCheckHold(ctx, { draftId: kept.draftId, formId: target.formId, target, fields, hidden, answers: draftAnswers, onlyKeys: [...pageKeys], form });
  if (unseen.length > 0) return pathTo(current.key, { msg: "name-checked" });
  const next = neighbourPage(pages, here, "next");
  if (next !== null) return pathTo(pages[next].key);
  if (settings.completion.reviewStep) return pathTo(current.key, { review: true });
  // Later pages are all hidden now (an answer on this page hid them): this page is the last, and it offers Submit.
  return pathTo(current.key);
}
