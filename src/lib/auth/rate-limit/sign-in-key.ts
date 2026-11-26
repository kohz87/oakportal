import { accountDigest } from "./account-digest";

export function signInKey(email: string): string {
  return "sign-in:account:" + accountDigest(email);
}
