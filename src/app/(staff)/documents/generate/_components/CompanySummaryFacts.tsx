import { KeyValue } from "@/components/ui/KeyValue";
import type { CompanySummary } from "@/server/generation/sources/load-company-summaries";

// One company's main details, a line each. What its record lacks is said, not left out.
export function CompanySummaryFacts({ summary }: { summary: CompanySummary }) {
  const facts: [string, string | null][] = [
    ["UEN", summary.uen],
    ["Registered address", summary.registeredAddress],
    ["Financial year end", summary.financialYearEnd],
    ["Directors", summary.directors.join(", ")],
    ["Secretary", summary.secretaries.join(", ")],
    ["Shareholders", summary.shareholders.join(", ")],
  ];
  return <KeyValue pairs={facts.map(([label, value]) => [label, value || <span className="mut">Not on record</span>])} />;
}
