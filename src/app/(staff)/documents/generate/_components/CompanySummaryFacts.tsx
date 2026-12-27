import { KeyValue } from "@/components/ui/KeyValue";
import type { CompanySummary } from "@/server/generation/sources/load-company-summaries";

// One company's main details, a line each. What its record lacks is said, not left out. Null: they are still being read.
export function CompanySummaryFacts({ summary }: { summary: CompanySummary | null }) {
  const facts: [string, string | null | undefined][] = [
    ["UEN", summary?.uen],
    ["Registered address", summary?.registeredAddress],
    ["Financial year end", summary?.financialYearEnd],
    ["Directors", summary?.directors.join(", ")],
    ["Secretary", summary?.secretaries.join(", ")],
    ["Shareholders", summary?.shareholders.join(", ")],
  ];
  return <KeyValue pairs={facts.map(([label, value]) => [label, value || <span className="mut">{summary ? "Not on record" : "…"}</span>])} />;
}
