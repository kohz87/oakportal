import { firstParam } from "./first-param";

// The page number of a list from ?page=. Anything that is not a whole number from 1 up reads as page 1.
export function readPage(value: string | string[] | undefined): number {
  const n = Number(firstParam(value));
  return Number.isInteger(n) && n >= 1 && n <= 100000 ? n : 1;
}
