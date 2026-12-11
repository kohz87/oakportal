import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { sectionLabel } from "@/app/(staff)/documents/forms/_lib/section-label";
import { isPageBoundary } from "@/server/forms/is-page-boundary";

export interface PreviewPage {
  /** The page's own heading. Null when the person who built the form gave none, and for a form with one page. */
  title: string | null;
  fields: PublicFormField[];
}

// A form's questions split into the pages a respondent steps through: a page break starts the next page and is not itself a
// question. A repeat-group marker is neither a break nor a question. Pages with nothing on them (two breaks in a row) are
// dropped, and a form with no breaks is one page.
export function splitFormPages(fields: readonly PublicFormField[]): PreviewPage[] {
  const raw: { label: string | null; fields: PublicFormField[] }[] = [{ label: null, fields: [] }];
  for (const field of fields) {
    if (isPageBoundary(field)) raw.push({ label: field.label, fields: [] });
    else if (field.type !== "PAGE_BREAK") raw[raw.length - 1]?.fields.push(field);
  }
  const kept = raw.filter((page) => page.fields.length > 0);
  return kept.map((page) => ({
    title: kept.length <= 1 ? null : sectionLabel(page.label),
    fields: page.fields,
  }));
}
