import { z } from "zod";

// The password policy for the backup lock. Only the length is checked; the Argon2id verifier does the rest.
export const backupPasswordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(256, "Keep the password to 256 characters.");
