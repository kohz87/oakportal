// A name for one batch that nobody can guess. (randomUUID needs a secure page, which a test of the live install over plain http is not.)
export function newSendKey(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
