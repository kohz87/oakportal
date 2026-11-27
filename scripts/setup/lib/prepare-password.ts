import { hashPassword } from "../../../src/lib/auth/hash-password";
import { assertAdminPassword } from "./assert-admin-password";
import type { AdminPassword } from "./first-admin-types";

export interface PreparedPassword {
  passwordHash: string;
  generatedPassword: string | null;
}

// Gets the password, checks the app's rules and hashes it with the app's own bcrypt function. Runs before anything is written.
export async function preparePassword(passwordFor: () => Promise<AdminPassword>): Promise<PreparedPassword> {
  const chosen = await passwordFor();
  assertAdminPassword(chosen.password);
  return {
    passwordHash: await hashPassword(chosen.password),
    generatedPassword: chosen.generated ? chosen.password : null,
  };
}
