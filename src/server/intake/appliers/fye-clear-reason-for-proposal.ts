const PREFIX = "Cleared by an accepted change";

// The reason recorded when an accepted proposal clears a company's year end: the proposal's title, so the audit entry says
// which change request did it. Always 5 to 200 characters; with no title there is no trailing colon.
export function fyeClearReasonForProposal(title: string | null): string {
  const name = (title ?? "").trim();
  const text = name ? PREFIX + ": " + name : PREFIX;
  return text.length > 200 ? text.slice(0, 199) + "…" : text;
}
