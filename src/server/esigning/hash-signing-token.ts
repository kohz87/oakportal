import { hashAccessToken } from "./public/hash-access-token";

// SHA-256 hex of a link token: the only form used to look a link up.
export function hashSigningToken(token: string): string {
  return hashAccessToken(token);
}
