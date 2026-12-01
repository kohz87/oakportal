import type { EnvelopeTypedReason } from "./load-envelope-stage-choices";

// The line under the typed envelope ID, worded by why the envelope has to be typed. Only a person who can open E-signing is told to copy the ID from there.
export function envelopeTypedHint(reason: EnvelopeTypedReason | null): string {
  if (reason === "internal") return "This task has no company, so there is no list of envelopes to choose from. Type the envelope's ID.";
  if (reason === "no-access") return "You cannot open E-signing, so the envelopes cannot be listed here. Ask someone who can for the envelope's ID and type it.";
  return "The envelope list could not be loaded just now. Type the envelope's ID (the last part of its page address in E-signing), or try again later.";
}
