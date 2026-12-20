import { sectionLabel } from "@/app/(staff)/documents/forms/_lib/section-label";
import { readInputType } from "@/lib/forms/input-type";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import type { PublicFormField } from "../public-form-view";

// One page of a public form: the questions from one page break up to the next. Shared by the public page, the staff
// preview and the review step, so every one of them splits a form the same way.
export interface FormPage {
  /** Key of the page break that starts the page; null for the first page of the form. Used as ?page=. */
  key: string | null;
  /** Heading shown above the page: the break's label unless blank or a builder default (sectionLabel). Null when the form has one page. */
  title: string | null;
  /** The page's fields in order, including static blocks, repeat markers and HIDDEN fields; never the break itself. */
  fields: PublicFormField[];
  /** True when at least one field is neither hidden by a rule nor type HIDDEN nor a repeat marker or block divider. */
  visible: boolean;
}

// Splits the form into pages at its page breaks. A break whose own rule hides it does not split the form (its questions
// join the page before, as in Oakcloud). A break inside a repeating section does not split it either. Pages with no
// fields are dropped, and a form with one page has no page titles.
export function planFormPages(fields: readonly PublicFormField[], hidden: ReadonlySet<string>): FormPage[] {
  const groups: { key: string | null; label: string | null; fields: PublicFormField[] }[] = [{ key: null, label: null, fields: [] }];
  let inRepeat = false;
  for (const field of fields) {
    const input = readInputType(field.inputType);
    if (input === "repeat_start") inRepeat = true;
    if (input === "repeat_end") inRepeat = false;
    if (isPageBoundary(field) && !inRepeat) {
      if (!hidden.has(field.key)) groups.push({ key: field.key, label: field.label, fields: [] });
      continue;
    }
    groups[groups.length - 1].fields.push(field);
  }
  const pages: FormPage[] = [];
  groups.forEach((group, index) => {
    if (group.fields.length === 0) return;
    pages.push({
      key: group.key,
      title: index === 0 ? null : sectionLabel(group.label),
      fields: group.fields,
      visible: group.fields.some((field) => {
        const input = readInputType(field.inputType);
        return !hidden.has(field.key) && field.type !== "HIDDEN" && input !== "repeat_start" && input !== "repeat_end" && input !== "block_divider";
      }),
    });
  });
  if (pages.length !== 1) return pages;
  return [{ ...pages[0], title: null }];
}
