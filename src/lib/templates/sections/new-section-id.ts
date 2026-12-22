// A new section id for the browser and the server. It uses getRandomValues, because randomUUID is missing on a page opened over plain http.
export function newSectionId(): string {
  return "s" + [...globalThis.crypto.getRandomValues(new Uint8Array(10))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
