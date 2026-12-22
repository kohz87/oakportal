import { ruleFieldOf } from "@/server/forms/rules/rule-field-of";
import type { FormSettings } from "@/lib/forms/settings/form-settings";
import { pruneHiddenAnswers } from "@/server/forms/rules/prune-hidden-answers";
import { ruleFieldKeys } from "@/server/forms/rules/rule-field-keys";
import { formPagePath } from "@/server/forms/public/form-page-path";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { firstStopPage } from "@/server/forms/public/pages/first-stop-page";
import { hiddenForStops } from "@/server/forms/public/pages/hidden-for-stops";
import { neighbourPage } from "@/server/forms/public/pages/neighbour-page";
import { pickCurrentPage } from "@/server/forms/public/pages/pick-current-page";
import { planFormPages } from "@/server/forms/public/pages/plan-form-pages";
import { isStaticField } from "@/server/forms/public/static-field-types";
import { findActiveStops } from "@/server/forms/public/pages/find-active-stops";
import { answersForRules } from "@/server/forms/public/answers-for-rules";
import type { RuleField } from "@/server/forms/rules/prune-hidden-answers";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { applyAlwaysToday } from "@/server/forms/public/apply-always-today";
import { knownAnswerOf } from "./known-answer-of";
import { leaveOffPageHidden } from "./leave-off-page-hidden";
import { applyUnpostedDefaults } from "@/server/forms/public/apply-unposted-defaults";
import { buildReviewSections, type ReviewSection } from "./build-review-sections";

export interface PagingState {
  mode: "page" | "review";
  pageKey: string | null;
  title: string | null;
  position: number;
  total: number;
  percent: number;
  hasBack: boolean;
  backHref: string | null;
  primary: "continue" | "review" | "submit";
  primaryLabel: string;
  /** A stop block is showing that nothing on this page can clear: the main button is not offered. */
  stopped: boolean;
  /** The answerable questions of this page, posted as the page's scope. */
  pageKeys: string[];
  /** Saved answers of questions on other pages that a rule on this page reads (plain values only). */
  known: Record<string, unknown>;
  /** Every question of the form in order, for the browser's rules: a rule on this page may read a question on another page. */
  ruleFields?: RuleField[];
  reviewTitle: string;
  reviewIntro: string | null;
  submitLabel: string;
}

export interface BuildFormPageViewInput {
  fields: PublicFormField[];
  answers: Record<string, unknown>;
  storedFiles: DraftUpload[];
  settings: FormSettings;
  publicId: string;
  draftToken: string | null;
  linkToken: string | null;
  pageParam: string | null;
  review: boolean;
  fieldErrors: Record<string, string>;
}

export interface FormPageView {
  fields: PublicFormField[];
  paging: PagingState | null;
  reviewSections: ReviewSection[] | null;
  /** The errors for this page's questions only (an error for another page is not shown here). */
  fieldErrors: Record<string, string>;
}

// What the public form shows now: all fields when the form is one page with no review step (today's page), otherwise the
// current page with its position, or the review step once every page has been answered. Pages are planned the same way as
// the staff preview. Hidden pages are skipped and a stop block holds the person on its page.
export function buildFormPageView(input: BuildFormPageViewInput): FormPageView {
  const { fields, answers, storedFiles, settings, publicId, draftToken, linkToken, pageParam, review, fieldErrors } = input;
  const ruleAnswers = answersForRules(fields, answers, storedFiles.map((file) => file.fieldKey));
  const { hidden, answers: shownAnswers } = pruneHiddenAnswers(fields, ruleAnswers);
  const pages = planFormPages(fields, hidden);
  const visible = pages.filter((page) => page.visible);
  const reviewStep = settings.completion.reviewStep;
  if (pages.length <= 1 && !reviewStep) return { fields, paging: null, reviewSections: null, fieldErrors };
  const pageHref = (pageKey: string | null): string => {
    const options = { draft: draftToken, link: linkToken, page: pageKey ?? undefined, stepped: true };
    return formPagePath(publicId, options);
  };
  const stopHidden = hiddenForStops(fields, shownAnswers, hidden);
  const stop = firstStopPage(pages, stopHidden);
  const total = visible.length + (reviewStep ? 1 : 0);
  const submitLabel = settings.completion.submitLabel ?? "Submit";
  const reviewTitle = settings.completion.reviewTitle ?? "Review and submit";
  const reviewIntro = settings.completion.reviewIntro;
  if (review && reviewStep && draftToken !== null && stop === -1) {
    const last = visible[visible.length - 1];
    return {
      fields: [],
      fieldErrors: {},
      // What review shows is what is sent: a read-only or hidden question reads as its default, a date that is always today as today.
      reviewSections: buildReviewSections(pages, hidden, applyAlwaysToday(fields, applyUnpostedDefaults(fields, answers, singaporeDayKey(new Date())), singaporeDayKey(new Date())), storedFiles, pageHref),
      paging: {
        mode: "review", pageKey: null, title: null, position: total, total, percent: 100,
        hasBack: last !== undefined, backHref: last ? pageHref(last.key) : null,
        primary: "submit", primaryLabel: submitLabel, stopped: false, pageKeys: [], known: {},
        reviewTitle, reviewIntro, submitLabel,
      },
    };
  }
  // Without a saved draft there is nothing to carry, so only the first page opens.
  const index = pickCurrentPage(pages, pageParam && draftToken !== null ? pageParam : null, stop);
  const page = pages[index];
  if (!page) return { fields, paging: null, reviewSections: null, fieldErrors };
  const position = Math.max(1, visible.indexOf(page) + 1);
  const next = neighbourPage(pages, index, "next");
  const back = neighbourPage(pages, index, "back");
  const primary: "continue" | "review" | "submit" = next !== null ? "continue" : reviewStep ? "review" : "submit";
  const pageFieldKeys = new Set(page.fields.map((field) => field.key));
  const shown = leaveOffPageHidden(page.fields, hidden);
  // Rules on this page may read an answer from another page: the saved value is kept here so the rule still works.
  const ruleKeys = new Set(fields.flatMap((field) => ruleFieldKeys(field.condition)));
  const known: Record<string, unknown> = {};
  for (const key of ruleKeys) {
    if (pageFieldKeys.has(key) || !Object.hasOwn(ruleAnswers, key)) continue;
    // A hidden or read-only question counts with its default, and a choice with Other text as its picked value, as on the server.
    const value = knownAnswerOf(ruleAnswers[key]);
    if (value !== null) known[key] = value;
  }
  // Continue is left off a page only when nothing on it can clear the stop (a stop whose rule reads a question on this page can
  // be cleared by changing that answer, so the button stays and the script hides it while the block shows).
  const clearable = findActiveStops(page.fields, stopHidden).some((block) => ruleFieldKeys(block.condition).some((key) => pageFieldKeys.has(key)));
  const stopped = stop !== -1 && index >= stop && !clearable;
  const pageErrors = Object.fromEntries(Object.entries(fieldErrors).filter(([key]) => pageFieldKeys.has(key.split("#")[0])));
  return {
    fields: shown,
    reviewSections: null,
    fieldErrors: pageErrors,
    paging: {
      mode: "page",
      pageKey: page.key,
      title: page.title,
      position,
      total,
      percent: Math.round((position / total) * 100),
      hasBack: back !== null,
      backHref: back !== null ? pageHref(pages[back].key) : null,
      primary,
      primaryLabel: primary === "continue" ? "Continue" : primary === "review" ? "Review answers" : submitLabel,
      stopped,
      ruleFields: fields.map(ruleFieldOf),
      pageKeys: shown.filter((field) => !isStaticField(field.type)).map((field) => field.key),
      known,
      reviewTitle,
      reviewIntro,
      submitLabel,
    },
  };
}
