// The line under a signer whose envelope has stopped (voided, declined or expired), worded for what is true of that link:
// a queued signer never received a link; voiding stops the link of everyone who had not signed; a declined or expired
// envelope's links still open but only show a closed screen. Returns null while the envelope is not stopped, or the signer is
// done (signed or declined; a signed signer's link to a voided envelope still opens, to say it was cancelled).
export function stoppedSignerText(recipientStatus: string, envelopeStatus: string): string | null {
  if (recipientStatus === "SIGNED" || recipientStatus === "DECLINED") return null;
  if (!["VOIDED", "DECLINED", "EXPIRED"].includes(envelopeStatus)) return null;
  if (recipientStatus === "QUEUED") return "Not sent yet";
  if (envelopeStatus === "VOIDED") return "Link no longer works";
  if (envelopeStatus === "EXPIRED") return "Link expired";
  return "Signing closed";
}
