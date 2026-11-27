import { hasIdNumberText } from "@/lib/crypto/id-number/has-id-number-text";

// The search text for page text, or null when it holds an NRIC/FIN-shaped number. A raw ID number is never matched in page text
// (imported text is kept as it was read and shown masked), so typing one finds nothing there and cannot confirm that a number is on file.
export function searchableTerm(term: string): string | null {
  return hasIdNumberText(term) ? null : term;
}
