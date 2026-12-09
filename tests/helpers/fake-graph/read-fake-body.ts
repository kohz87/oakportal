// The body of a fetch call: JSON parsed, else the text, else raw bytes. A token request's client_secret is replaced by "[redacted]".
export function readFakeBody(init: RequestInit | undefined): { body: unknown; bytes: Uint8Array | null; sentSecret: boolean } {
  const raw = init?.body;
  if (raw === undefined || raw === null) return { body: undefined, bytes: null, sentSecret: false };
  if (raw instanceof Uint8Array) return { body: undefined, bytes: raw, sentSecret: false };
  const text = raw instanceof URLSearchParams ? raw.toString() : String(raw);
  const sentSecret = /client_secret=/.test(text);
  const redacted = text.replace(/(client_secret=)[^&]*/, "$1[redacted]");
  try {
    return { body: JSON.parse(redacted), bytes: null, sentSecret };
  } catch {
    return { body: redacted, bytes: null, sentSecret };
  }
}
