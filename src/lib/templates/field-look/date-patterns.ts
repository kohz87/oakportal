// The ways of printing a date a person picks from, as the patterns format-pattern-date.ts reads; a field can have any other pattern of the same parts too (is-field-date-pattern.ts). The pattern itself is what is stored. "d MMM yyyy" is how every
// date prints without one.
export const FIELD_DATE_PATTERNS = [
  "d MMM yyyy", "dd MMM yyyy", "d MMMM yyyy", "dd MMMM yyyy", "do MMMM yyyy", "do MMM yyyy", "d MMMM, yyyy", "MMMM d, yyyy", "MMM d, yyyy", "MMMM dd, yyyy",
  "dddd, d MMMM yyyy", "dddd, dd MMMM yyyy", "dddd, MMMM d, yyyy", "dddd d MMMM yyyy", "ddd, d MMM yyyy", "d/M/yyyy", "dd/MM/yyyy", "d/M/yy", "dd/MM/yy", "M/d/yyyy", "MM/dd/yyyy",
  "d-M-yyyy", "dd-MM-yyyy", "d-MMM-yyyy", "dd-MMM-yyyy", "d-MMM-yy", "dd-MMM-yy", "d.M.yyyy", "dd.MM.yyyy", "dd MM yyyy", "yyyy-MM-dd", "yyyy/MM/dd", "d MMM yy", "dd MMM yy", "d MMMM yy",
  "MMMM yyyy", "MMM yyyy", "MMM yy", "MM/yyyy", "d MMMM", "dd MMMM", "d MMM", "dd MMM", "do MMMM", "MMMM d", "dddd", "do", "dd", "d", "MMMM", "MMM", "MM", "yyyy", "yy",
] as const;
