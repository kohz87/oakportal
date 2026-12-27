import type { OpenedCompany } from "./setup-types";

// Whether the server says that this document cannot be made, for a reason no box of the page can mend: a section or an agreement that is missing. It is not complete then, whatever is filled in.
export function cannotBeMade(company: Pick<OpenedCompany, "problems">, templateId: string): boolean {
  return company.problems.some((problem) => (problem.templateId ?? templateId) === templateId && !problem.key && !problem.gone);
}
