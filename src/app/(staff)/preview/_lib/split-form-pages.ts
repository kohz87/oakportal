import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { pageTitle } from "@/app/(staff)/documents/forms/_lib/page-title";

export interface PreviewPage {
  /** The page's own title, or "Page 2" when the person who built the form gave none. Null for a form with one page. */
  title: string | null;
  fields: PublicFormField[];
}

// A form's questions split into the pages a respondent steps through: a page break starts the next page and is not itself a
// question. Pages with nothing on them (two breaks in a row) are dropped, and a form with no breaks is one page.
export function splitFormPages(fields: readonly PublicFormField[]): PreviewPage[] {
  const raw: { label: string | null; fields: PublicFormField[] }[] = [{ label: null, fields: [] }];
  for (const field of fields) {
    if (field.type === "PAGE_BREAK") raw.push({ label: field.label, fields: [] });
    else raw[raw.length - 1]?.fields.push(field);
  }
  const kept = raw.filter((page) => page.fields.length > 0);
  return kept.map((page, index) => ({
    title: kept.length <= 1 ? null : pageTitle(page.label, index + 1, kept.length),
    fields: page.fields,
  }));
}
