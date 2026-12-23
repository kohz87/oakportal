import type { SignaturePurpose } from "@/lib/templates/sections/oak-node-schemas";

// Whose signature a block of an engagement letter is for, in words.
export const SIGNATURE_PURPOSE_LABELS: Record<SignaturePurpose, string> = {
  provider: "The firm",
  clientAcceptance: "The client, accepting the letter",
  statementOfWork: "The client, for a statement of work",
  specimen: "Specimen of an authorised representative",
};
