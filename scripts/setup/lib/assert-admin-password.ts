import { failedPasswordRules } from "../../../src/server/auth/password-rules";

// The same rules the app applies to a new password. Throws before anything is written.
export function assertAdminPassword(password: string): void {
  const failed = failedPasswordRules(password);
  if (failed.length > 0) {
    throw new Error("The admin password does not meet the rules: " + failed.map((rule) => rule.message).join("; ") + ".");
  }
}
