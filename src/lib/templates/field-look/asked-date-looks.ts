// How a date that is asked for can print, as Insert field offers it: patterns of the date (date-patterns.ts) with the words between them. Every other pattern is under "Field prints".
export const ASKED_DATE_LOOKS: readonly (readonly ({ pattern: string } | { words: string })[])[] = [
  [{ pattern: "d MMMM yyyy" }],
  [{ pattern: "d MMM yyyy" }],
  [{ pattern: "do MMMM yyyy" }],
  [{ pattern: "d" }, { words: " day of " }, { pattern: "MMMM" }, { words: ", " }, { pattern: "yyyy" }],
];
