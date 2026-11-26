import { randomBytes } from "node:crypto";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { hashSigningToken } from "./hash-signing-token";

export interface MintedToken {
  token: string;
  hash: string;
  encrypted: string;
}

// A new link token. The clear token goes to the caller only; the database gets the hash and the encrypted copy.
export function mintRecipientToken(): MintedToken {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashSigningToken(token), encrypted: encryptText(token) };
}
