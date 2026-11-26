import { hashRequestToken } from "../hash-request-token";

// The rate-limit key for uploads through one request link.
export function uploadRateKey(token: string): string {
  return "upload:token:" + hashRequestToken(token);
}
