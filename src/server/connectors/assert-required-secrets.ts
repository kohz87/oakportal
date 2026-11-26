import type { ConnectorType } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { REQUIRED_SECRET_KEYS, REQUIRED_SECRET_MESSAGES } from "./secret-keys";

// Throws a field error for each required secret that is still missing after the merge.
export function assertRequiredSecrets(type: ConnectorType, merged: Record<string, unknown>): void {
  const fieldErrors: Record<string, string[]> = {};
  for (const key of REQUIRED_SECRET_KEYS[type]) {
    const value = merged[key];
    if (typeof value !== "string" || value.length === 0) {
      fieldErrors[key] = [REQUIRED_SECRET_MESSAGES[key] ?? "Enter this value."];
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError("Some fields are invalid", fieldErrors);
  }
}
