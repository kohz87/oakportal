import { countNoun } from "@/lib/labels/count-noun";

// The line beside Next on the two steps that pick: how much is picked, and how many documents that makes. Empty while nothing is, which the button says itself.
export function batchCountText(step: 1 | 2, templates: number, companies: number): string {
  if (step === 1) return templates === 0 ? "" : countNoun(templates, "document") + " selected";
  return companies === 0 ? "" : countNoun(companies, "company", "companies") + " selected, " + countNoun(templates * companies, "document") + " to make";
}
