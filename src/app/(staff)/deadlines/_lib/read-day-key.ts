import { first } from "./first-search-value";

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

// A "YYYY-MM-DD" search param, or undefined when it is missing or malformed.
export function dayKey(value: string | string[] | undefined): string | undefined {
  const text = first(value);
  return text && DAY_KEY.test(text) ? text : undefined;
}
