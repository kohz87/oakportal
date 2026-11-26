const MASK = "••••";

// Builds the display mask from the stored prefix (first character) and last four characters: S••••421D.
// hasId says whether an ID number is recorded at all (idNumberEncrypted is set). A recorded short number has
// no prefix or last four, so it shows only the bare mask. No recorded number returns null.
export function maskIdNumber(
  prefix: string | null | undefined,
  last4: string | null | undefined,
  hasId: boolean,
): string | null {
  if (!hasId) return null;
  if (!last4) return MASK;
  return (prefix ?? "") + MASK + last4;
}
