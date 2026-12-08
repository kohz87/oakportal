import { SignJWT, type JWTPayload } from "jose";
import type { SigningKey } from "./make-signing-key";

// Signs an id_token with the given claims exactly as given (the test sets iss, aud, exp, iat itself). The key id is the key's, unless
// `kid` says otherwise; `signWith` signs with another private key (the header still names the tenant key's id), to forge a token.
export async function mintIdToken(key: SigningKey, claims: JWTPayload, forge: { kid?: string; signWith?: CryptoKey } = {}): Promise<string> {
  return new SignJWT(claims).setProtectedHeader({ alg: "RS256", kid: forge.kid ?? String(key.jwk.kid) }).sign(forge.signWith ?? key.privateKey);
}
