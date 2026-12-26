// A stored name as a person may read it. Sections were called partials and standard clauses until 26 Dec 2026, and the permission, the audit actions and the tables keep those
// names: PARTIAL_CREATED reads SECTION_CREATED, partials reads sections and TemplatePartialVersion.settings reads TemplateSectionVersion.settings. Every other name comes back as it is.
export function shownCode(code: string): string {
  return code.replace(/PARTIAL|CLAUSE/g, "SECTION").replace(/Partial|Clause/g, "Section").replace(/(?<![a-z])(?:partial|clause)/g, "section");
}
