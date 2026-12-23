const MAX_LENGTH = 40;
// The parts of a date format-pattern-date.ts prints, each by itself (five d's are no part), and what may stand between them.
const PATTERN = /^(?:(?<!y)(?:yyyy|yy)(?!y)|(?<!M)M{1,4}(?!M)|(?<!d)(?:do|d{1,4})(?!d)|[ ,./()–-])+$/;

// Whether a stored value is a date pattern a field can print: only parts of a day, month, year or weekday with plain signs between them, and at least one part.
export function isFieldDatePattern(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_LENGTH && value === value.trim() && /[dMy]/.test(value) && PATTERN.test(value);
}
