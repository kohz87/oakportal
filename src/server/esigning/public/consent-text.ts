// The consent the signer agrees to before signing. Stored with the consent version on the envelope.
export const CONSENT_TEXT =
  "I agree to use electronic signatures for this document. My signature and the details recorded with it, including the time, IP address and browser, are kept as the audit trail.";

// The same consent, worded for how many documents the signer is shown.
export function consentText(documentCount: number): string {
  return documentCount > 1 ? CONSENT_TEXT.replace("for this document.", "for these documents.") : CONSENT_TEXT;
}
