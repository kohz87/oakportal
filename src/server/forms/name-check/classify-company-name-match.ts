import { areCompanyNamesSimilar } from "./are-company-names-similar";
import { canonicalizeCompanyName } from "./canonicalize-company-name";

export type CompanyNameMatchKind = "IDENTICAL" | "SIMILAR_WARNING";

// How a proposed name matches one registered name: IDENTICAL when the identical keys are equal, SIMILAR_WARNING when the names are
// similar, or null when there is no match.
export function classifyCompanyNameMatch(proposedName: string, existingName: string): CompanyNameMatchKind | null {
  const proposed = canonicalizeCompanyName(proposedName);
  const existing = canonicalizeCompanyName(existingName);
  if (proposed.identicalKey && proposed.identicalKey === existing.identicalKey) return "IDENTICAL";
  return areCompanyNamesSimilar(proposedName, existingName) ? "SIMILAR_WARNING" : null;
}
