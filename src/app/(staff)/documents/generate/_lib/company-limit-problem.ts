import { companyLimit } from "./company-limit";

// Why the chosen companies cannot go on (more than one batch holds with these templates), or null.
export function companyLimitProblem(companyCount: number, templateCount: number): string | null {
  const limit = companyLimit(templateCount);
  if (companyCount <= limit) return null;
  return "A batch holds up to " + limit + " companies with these templates. Remove " + (companyCount - limit) + " in Shared setup.";
}
