// The forms of a company's UEN to look up in the ACRA copy: trimmed as typed, and in upper case (ACRA writes UENs in capitals; the sync
// ignores case and the spaces around a UEN, so a company typed as " 201943184w" still finds its record).
export function acraUenForms(uen: string): string[] {
  const trimmed = uen.trim();
  return [...new Set([trimmed, trimmed.toUpperCase()])];
}
