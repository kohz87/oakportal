import { sortKeys } from "./sort-keys";

// Stable JSON text: object keys sorted at every depth, so equal definitions hash equally.
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}
