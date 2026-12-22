// An id for a signature block added to a document that is already made. It is random, so it is never one that a block taken out before had. Works in
// the browser too, also on a page without https.
export function newSignatureId(): string {
  return "s" + [...globalThis.crypto.getRandomValues(new Uint8Array(12))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
