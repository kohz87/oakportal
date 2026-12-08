import { exportJWK, generateKeyPair, type JWK } from "jose";

export type SigningKey = { privateKey: CryptoKey; jwk: JWK };

// A made-up RSA key for the tenant, for tests: the private key signs the id_token, the public JWK is what the fake JWKS endpoint serves.
export async function makeSigningKey(kid: string): Promise<SigningKey> {
  const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
  return { privateKey, jwk: { ...(await exportJWK(publicKey)), kid, alg: "RS256", use: "sig" } };
}
