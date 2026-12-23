// A date pattern of a Word file as a code for the report: its day, month and year parts and signs, with an x for every other letter, so that no wording gets in.
export function datePatternCode(pattern: string): string {
  return pattern.replace(/[^dMyDY ,./()'"–-]/g, "x").slice(0, 60);
}
