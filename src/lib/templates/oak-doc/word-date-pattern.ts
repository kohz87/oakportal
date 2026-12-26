// A date pattern of a Word file in the letters Oakportal reads: Word takes a day and a year in capitals too (DD MMMM YYYY). M stays, for a small one is minutes.
export function wordDatePattern(pattern: string): string {
  return pattern.trim().replace(/D+|Y+/g, (part) => part.toLowerCase());
}
