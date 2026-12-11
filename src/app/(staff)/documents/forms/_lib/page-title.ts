import { sectionLabel } from "./section-label";

// The title of one page of a form's answers. The builder's own element name ("Page break") is not a title, so a page without
// a real one reads "Page 2". With several pages the first is "Page 1"; a form with one page has "Answers".
export function pageTitle(label: string | null | undefined, page: number, pages: number): string {
  const text = sectionLabel(label);
  if (text) return text;
  if (pages <= 1) return "Answers";
  return "Page " + page;
}
