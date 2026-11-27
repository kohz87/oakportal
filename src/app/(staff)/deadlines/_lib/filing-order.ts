import { FILING_CHIPS } from "./filing-chips";

// Sort position of a filing type: ECI, Form C, AGM, AR first, then the rest by name.
export function filingOrder(code: string): number {
  const index = FILING_CHIPS.findIndex((item) => item.code === code);
  return index === -1 ? FILING_CHIPS.length : index;
}
