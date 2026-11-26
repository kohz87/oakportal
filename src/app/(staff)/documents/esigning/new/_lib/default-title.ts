import { stripExtension } from "./strip-extension";

// The envelope title from the first document: "Loan agreement", or "Loan agreement and 2 more".
export function defaultEnvelopeTitle(documentNames: readonly string[]): string {
  if (documentNames.length === 0) return "New envelope";
  const first = stripExtension(documentNames[0]);
  const extra = documentNames.length - 1;
  if (extra <= 0) return first;
  return first + " and " + extra + " more";
}
