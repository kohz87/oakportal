import type { OpenedCompany } from "./setup-types";

// What the server says keeps this document from being made that no box of the page is for, in words: a missing section, an agreement or a scope of work, a resolution that cannot be printed. SetupNotices shows them.
export function documentStops({ problems }: Pick<OpenedCompany, "problems">, templateId: string): string[] {
  return problems.flatMap((problem) => (problem.key || problem.gone || (problem.templateId ?? templateId) !== templateId ? [] : [problem.message]));
}
