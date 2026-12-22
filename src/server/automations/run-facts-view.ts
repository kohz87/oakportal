import { COMPANY_CONDITION_FIELDS } from "./company-condition-fields";
import { displayValue } from "./fact-display-value";

// The answer facts (or a new company's facts) of a run as plain rows for the run detail. Every text is masked again here (ID numbers never
// show). Pure.
export function runFactsView(facts: unknown, questionLabels: Record<string, string>): { label: string; value: string }[] {
  if (!facts || typeof facts !== "object" || Array.isArray(facts)) return [];
  // Only answers and company facts have a plain label. Other facts are record ids, which the run page shows as a link instead.
  const company = COMPANY_CONDITION_FIELDS.flatMap((field) => {
    const value = (facts as Record<string, unknown>)[field.key];
    return typeof value === "string" ? [{ label: field.label, value: field.options.find((option) => option.value === value)?.label ?? displayValue(value) }] : [];
  });
  const answers = Object.entries(facts as Record<string, unknown>).filter(([key]) => key.startsWith("answer."));
  return [
    ...company,
    ...answers.map(([key, value]) => ({ label: questionLabels[key.slice("answer.".length)] ?? key.slice("answer.".length), value: displayValue(value) })),
  ];
}
