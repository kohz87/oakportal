// "YA 2026" for tax filings that carry a year of assessment or a YA period key, otherwise "FY 2024" from the period key; anything else as is.
export function periodLabel(periodKey: string | null, yearOfAssessment: number | null | undefined, ruleCode: string | null): string {
  if (yearOfAssessment && (ruleCode === "SG_ECI" || ruleCode === "SG_FORM_C")) return "YA " + String(yearOfAssessment);
  const assessment = /^YA(\d{4})/.exec(periodKey ?? "");
  if (assessment) return "YA " + assessment[1];
  const year = /^(?:FY|ANNUALLY:)(\d{4})/.exec(periodKey ?? "");
  if (year) return "FY " + year[1];
  return periodKey ?? "—";
}
