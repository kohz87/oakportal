import { accountDigest } from "./account-digest";

// The per-account key of Microsoft sign-in. It is not the password key, so guessing a person's password cannot lock them out of a
// Microsoft sign-in that Microsoft has already verified (and the other way round). The global key is shared.
export function microsoftSignInKey(account: string): string {
  return "sign-in:microsoft:" + accountDigest(account);
}
