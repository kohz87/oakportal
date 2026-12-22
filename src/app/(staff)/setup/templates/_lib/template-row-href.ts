import type { TemplateListRow } from "./template-rows";

// Where a click on a template row goes. Generate (the default) opens the wizard with that template, except for a template that is off and a
// Word template whose file is missing, which open their own page (nothing can be generated from them). Edit opens the template's page, where the wording and the PDF preview are.
export function templateRowHref(row: Pick<TemplateListRow, "id" | "isActive" | "wordTemplate" | "wordFileMissing">, editing: boolean): string {
  if (editing || !row.isActive || (row.wordTemplate && row.wordFileMissing)) return "/setup/templates/" + row.id;
  return "/documents/generate?template=" + row.id;
}
