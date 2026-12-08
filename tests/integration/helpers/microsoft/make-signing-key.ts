import { exportJWK, generateKeyPair, type JWK } from "jose";

export type SigningKey = { privateKey: CryptoKey; privateJwk: JWK; jwk: JWK };

// A made-up RSA key for the tenant, for tests: the private key signs the id_token, the public JWK is what the fake JWKS endpoint serves.
// The public JWK carries no alg, as Microsoft's published keys don't, so only the verifier's own algorithm list can refuse another algorithm.
export async function makeSigningKey(kid: string): Promise<SigningKey> {
  const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
  return { privateKey, privateJwk: await exportJWK(privateKey), jwk: { ...(await exportJWK(publicKey)), kid, use: "sig" } };
}
