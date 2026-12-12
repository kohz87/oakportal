// The short reference staff read to tell two envelopes with the same title apart: the last six characters of the envelope id.
export function envelopeReference(envelopeId: string): string {
  return envelopeId.slice(-6).toUpperCase();
}
