import type { SignaturePurpose } from "@/lib/templates/sections/oak-node-schemas";

const PURPOSES: ReadonlyMap<string, SignaturePurpose> = new Map([
  ["oakdoc.signature.v1.provider", "provider"],
  ["oakdoc.signature.v1.client-acceptance", "clientAcceptance"],
  ["oakdoc.signature.v1.sow-client", "statementOfWork"],
  ["oakdoc.signature.v1.authorised-representative-specimen", "specimen"],
]);

// Whose signature a Word signature marker is for; null for any other control, and for a marker of a kind Oakportal does not know.
export function signaturePurposeOf(tag: string): SignaturePurpose | null {
  return PURPOSES.get(tag) ?? null;
}
