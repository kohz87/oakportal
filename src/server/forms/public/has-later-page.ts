import { pruneHiddenAnswers } from "../rules/prune-hidden-answers";
import { neighbourPage } from "./pages/neighbour-page";
import { pickCurrentPage } from "./pages/pick-current-page";
import { planFormPages } from "./pages/plan-form-pages";
import type { PublicFormField } from "./public-form-view";
import { answersForRules } from "./answers-for-rules";

// Whether a visible page comes after the page a post came from, with the answers as they stand now. The page's main button
// was chosen when it was opened, so an answer given on it can have made a later page appear.
export function hasLaterPage(fields: readonly PublicFormField[], answers: Record<string, unknown>, fileKeys: readonly string[], pageKey: string | null): boolean {
  const { hidden } = pruneHiddenAnswers(fields, answersForRules(fields, answers, fileKeys));
  const pages = planFormPages(fields, hidden);
  return neighbourPage(pages, pickCurrentPage(pages, pageKey, -1), "next") !== null;
}
