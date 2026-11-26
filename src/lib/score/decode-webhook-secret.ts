const PREFIX = "whsec_";
// Same shape Score accepts (packages/contract: /^whsec_[A-Za-z0-9+/]+=*$/). Padding is optional.
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

// Standard Webhooks secret: "whsec_" followed by base64 of the key bytes (Score makes 32 random bytes). Returns the key bytes.
export function decodeWebhookSecret(secret: string): Buffer {
  if (!secret.startsWith(PREFIX)) throw new Error("Score secret must start with whsec_.");
  const encoded = secret.slice(PREFIX.length);
  if (!BASE64.test(encoded)) throw new Error("Score secret is not valid base64 after whsec_.");
  const key = Buffer.from(encoded, "base64");
  if (key.length === 0) throw new Error("Score secret decodes to no key bytes.");
  return key;
}
