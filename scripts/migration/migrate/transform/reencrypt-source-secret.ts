import { encryptText } from "@/lib/crypto/encrypt-text";

export type SecretReshape = (plain: Record<string, unknown>) => Record<string, unknown> | null;

// R10: takes the plain text of an Oakcloud secret (a JSON object), optionally reshapes it, and encrypts it with
// Oakportal's ENCRYPTION_KEY. Returns null when the reshape refuses the value. The plain text lives only in memory;
// error messages are fixed text, never the value (a JSON parse error would echo it).
export function reencryptSourceSecret(plain: string, reshape?: SecretReshape): string | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(plain);
  } catch {
    throw new Error("A source secret is not a JSON object.");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("A source secret is not a JSON object.");
  }
  const shaped = reshape ? reshape(parsed as Record<string, unknown>) : (parsed as Record<string, unknown>);
  return shaped === null ? null : encryptText(JSON.stringify(shaped));
}
