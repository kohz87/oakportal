import { importJWK, SignJWT, type JWTPayload } from "jose";
import type { SigningKey } from "./make-signing-key";

// A token that names another algorithm than RS256, for tests of the RS256-only rule: HS256 (signed with a made-up secret), "none" (no
// signature), or PS256 / RS512 signed with the tenant's own key (which a verifier that did not limit the algorithm would accept).
export async function mintForgedAlgIdToken(key: SigningKey, claims: JWTPayload, alg: "HS256" | "none" | "PS256" | "RS512"): Promise<string> {
  const kid = String(key.jwk.kid);
  if (alg === "HS256") {
    return new SignJWT(claims).setProtectedHeader({ alg, kid }).sign(new TextEncoder().encode("made-up-hmac-secret-for-the-test-0123456789"));
  }
  if (alg === "PS256" || alg === "RS512") {
    return new SignJWT(claims).setProtectedHeader({ alg, kid }).sign(await importJWK(key.privateJwk, alg));
  }
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return part({ alg: "none", kid }) + "." + part(claims) + ".";
}
