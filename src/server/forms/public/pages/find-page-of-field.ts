import type { FormPage } from "./plan-form-pages";

// The index of the page that holds a question. A repeat entry's error ("key#2") finds the page of its section.
export function findPageOfField(pages: readonly FormPage[], fieldKey: string): number | null {
  const base = fieldKey.split("#")[0];
  const index = pages.findIndex((page) => page.fields.some((field) => field.key === base));
  return index >= 0 ? index : null;
}
