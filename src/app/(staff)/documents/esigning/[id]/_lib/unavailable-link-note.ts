import type { SigningLinkRowState } from "./signing-link-row-state";

// What a live signer's unavailable link says under their name. A note that already names who is waited for needs no more.
export function unavailableLinkNote(link: SigningLinkRowState, note: string | null): string | null {
  if (link.kind !== "unavailable") return null;
  if (link.recovery === "void") return "Void this envelope and send a new one";
  if (link.recovery === "new-link") return "Link unavailable";
  return note?.startsWith("Waiting for") ? null : "Their link opens after another signer signs";
}
