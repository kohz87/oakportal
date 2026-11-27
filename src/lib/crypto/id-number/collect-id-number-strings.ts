import { hasIdNumberText } from "./has-id-number-text";

// Every string inside the JSON value that holds an NRIC/FIN-shaped number, unmasked, in reading order. Used by the audited reveal.
export function collectIdNumberStrings(value: unknown): string[] {
  if (typeof value === "string") return hasIdNumberText(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(collectIdNumberStrings);
  if (value !== null && typeof value === "object") return Object.values(value).flatMap(collectIdNumberStrings);
  return [];
}
