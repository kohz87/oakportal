import { FILING_CHIPS } from "./filing-chips";

// The filing-type rule codes in a comma-separated "rules" param. Unknown codes are dropped.
export function readRules(value: string | undefined): string[] | undefined {
  const asked = (value ?? "").split(",");
  const picked = FILING_CHIPS.map((chip) => chip.code as string).filter((code) => asked.includes(code));
  return picked.length > 0 ? picked : undefined;
}
