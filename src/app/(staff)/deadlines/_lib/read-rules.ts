import { FILING_CHIPS } from "./filing-chips";

// The filing-type rule codes in a comma-separated "rules" param, written as readable words (eci, form-c) or, in older links, as
// rule codes (SG_ECI). Unknown values are dropped.
export function readRules(value: string | undefined): string[] | undefined {
  const asked = (value ?? "").split(",").map((item) => item.trim());
  const picked = FILING_CHIPS.filter((chip) => asked.includes(chip.slug) || asked.includes(chip.code)).map((chip) => chip.code as string);
  return picked.length > 0 ? picked : undefined;
}
