import type { SsicOption } from "./use-ssic-search";

const FIVE_DIGITS = /^\d{5}$/;

// What leaving the SSIC box (Tab, a click away, or Enter with nothing highlighted) does with what is typed: a blank box clears
// the code; five digits are kept, and when the list shows that exact code its description is filled in too; anything else
// puts back the last kept code.
export function resolveSsicLeave(text: string, kept: string, options: readonly SsicOption[]): { value: string; option: SsicOption | null } {
  const typed = text.trim();
  if (typed === "") return { value: "", option: null };
  if (FIVE_DIGITS.test(typed)) return { value: typed, option: options.find((option) => option.code === typed) ?? null };
  return { value: kept, option: null };
}
