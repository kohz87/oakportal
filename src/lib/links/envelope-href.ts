/** The page of one e-signing envelope. */
export function envelopeHref(envelopeId: string): string {
  return "/documents/esigning/" + encodeURIComponent(envelopeId);
}
