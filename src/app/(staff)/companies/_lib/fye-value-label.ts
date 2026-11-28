import { fyeLabel } from "@/lib/labels/fye-label";
import { parseFyeOptionValue } from "./parse-fye-option-value";

// The label for a "month-day" year-end value that is not one of the listed options, for example "29 Feb".
export function fyeValueLabel(value: string): string {
  const parsed = parseFyeOptionValue(value);
  return (parsed && fyeLabel(parsed.financialYearEndDay, parsed.financialYearEndMonth)) || value;
}
