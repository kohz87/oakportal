// The address of an envelope made here: the e-signing wizard at the first step that needs somebody, or at its last, where everything is checked before it is sent (checkStep). One that
// went out since shows its own page there.
export function envelopeHref(envelopeId: string): string {
  return "/documents/esigning/new?envelope=" + envelopeId + "&check=1";
}
