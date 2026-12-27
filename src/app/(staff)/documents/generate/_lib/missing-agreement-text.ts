import { countNoun } from "@/lib/labels/count-noun";
import { joinNames } from "@/lib/labels/join-names";

// What is missing and what for: the companies without a service agreement, and the documents that print one. One company is named; several are counted, as a list of them follows.
export function missingAgreementText(companies: readonly string[], documents: readonly string[]): string {
  const who = companies.length === 1 ? companies[0] + " has" : countNoun(companies.length, "company", "companies") + " have";
  return who + " no service agreement yet. " + (documents.length === 1 ? "The " + documents[0] + " needs one." : joinNames(documents.map((name) => "the " + name)).replace(/^t/, "T") + " need one.");
}
