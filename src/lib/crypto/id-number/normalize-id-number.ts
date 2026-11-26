// Canonical form of an ID number: upper case, no spaces or dashes. Applied before encrypting, hashing and comparing.
export function normalizeIdNumber(value: string): string {
  return value.replace(/[\s-]+/g, "").toUpperCase();
}
