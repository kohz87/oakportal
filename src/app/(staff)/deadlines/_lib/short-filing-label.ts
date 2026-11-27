import { FILING_CHIPS } from "./filing-chips";

// The short filing name (ECI, Form C, AGM, AR) for a rule code; any other rule keeps its own name.
export function shortFilingLabel(code: string | null, name: string | null): string {
  const chip = FILING_CHIPS.find((item) => item.code === code);
  return chip ? chip.label : (name ?? code ?? "Other");
}
