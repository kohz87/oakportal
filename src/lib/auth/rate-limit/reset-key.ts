import { accountDigest } from "./account-digest";

export function resetKey(email: string): string {
  return "reset:account:" + accountDigest(email);
}
