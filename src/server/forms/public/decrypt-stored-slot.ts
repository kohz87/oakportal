import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";

export function decryptStoredSlot(kept: unknown): string {
  const encrypted = kept !== null && typeof kept === "object" && !Array.isArray(kept)
    ? (kept as { encrypted?: unknown }).encrypted
    : undefined;
  if (typeof encrypted !== "string") return "";
  try {
    return decryptIdNumber(encrypted);
  } catch {
    return "";
  }
}
