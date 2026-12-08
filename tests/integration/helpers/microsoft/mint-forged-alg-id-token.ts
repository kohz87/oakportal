import { SignJWT, type JWTPayload } from "jose";
import type { SigningKey } from "./make-signing-key";

// A token that names another algorithm than RS256, for tests of the RS256-only rule: HS256 (signed with a made-up secret) or "none" (no signature).
export async function mintForgedAlgIdToken(key: SigningKey, claims: JWTPayload, alg: "HS256" | "none"): Promise<string> {
  if (alg === "HS256") {
    return new SignJWT(claims).setProtectedHeader({ alg, kid: String(key.jwk.kid) }).sign(new TextEncoder().encode("made-up-hmac-secret-for-the-test-0123456789"));
  }
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return part({ alg: "none", kid: key.jwk.kid }) + "." + part(claims) + ".";
}
