import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { FormPage } from "@/server/forms/public/pages/plan-form-pages";
import { reviewEntriesOf } from "./review-entries-of";

export interface ReviewEntry {
  key: string;
  label: string;
  /** The answer as plain text, or "Not provided" when blank. */
  value: string;
  blank: boolean;
}

export interface ReviewSection {
  pageKey: string | null;
  title: string;
  /** The link that opens this page to change it. */
  href: string;
  entries: ReviewEntry[];
}

// One section per visible page, with its answerable questions (not hidden by a rule, not static, not a HIDDEN answer).
// A page with no answerable question (only text) has no card. Page numbers count every visible page, as the progress does.
export function buildReviewSections(
  pages: readonly FormPage[],
  hidden: ReadonlySet<string>,
  answers: Record<string, unknown>,
  files: readonly DraftUpload[],
  hrefFor: (pageKey: string | null) => string,
): ReviewSection[] {
  return pages
    .filter((page) => page.visible)
    .map((page, index) => ({
      pageKey: page.key,
      title: page.title ?? "Page " + (index + 1),
      href: hrefFor(page.key),
      entries: reviewEntriesOf(page.fields, hidden, answers, files),
    }))
    .filter((section) => section.entries.length > 0);
}
