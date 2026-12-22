import type { MappingTarget } from "./mapping-targets";

const NUMBER_TARGETS: readonly string[] = ["company.financialYearEndDay", "company.financialYearEndMonth"];
const YES_NO_TARGETS: readonly string[] = ["company.isGstRegistered", "company.isRegisteredCharity"];

// A form answer is text; a few record fields hold a number or a yes or no. Text that is neither is left as it is, so the
// person checking the item sees what was typed and the apply says what is wrong with it.
export function toTargetValue(target: MappingTarget, text: string): string | number | boolean {
  const trimmed = text.trim();
  if (NUMBER_TARGETS.includes(target) && /^\d{1,2}$/.test(trimmed)) return Number(trimmed);
  if (YES_NO_TARGETS.includes(target)) {
    if (/^(yes|true)$/i.test(trimmed)) return true;
    if (/^(no|false)$/i.test(trimmed)) return false;
  }
  return text;
}
