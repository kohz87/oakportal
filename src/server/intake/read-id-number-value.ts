import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { AppError } from "@/lib/errors";

// Returns the clear ID number for the applier only. Called after a person accepted the field.
export function readIdNumberValue(value: unknown): string {
  const encrypted = (value as { encrypted?: unknown } | null)?.encrypted;
  if (typeof encrypted !== "string") {
    throw new AppError("This ID number change cannot be read. Reject it and enter the number again.", "ID_VALUE_INVALID", 422);
  }
  return decryptIdNumber(encrypted);
}
