import type { AddressValue } from "./bizfile-field-drafts";

// True when every part of two addresses matches, ignoring case and spacing. A missing address never matches.
export function addressSame(incoming: AddressValue, current: AddressValue | null): boolean {
  if (!current) return false;
  const part = (value: string | null | undefined) => (value ?? "").trim().toUpperCase();
  const keys = ["block", "streetName", "level", "unit", "buildingName", "postalCode"] as const;
  return keys.every((key) => part(incoming[key]) === part(current[key]));
}
