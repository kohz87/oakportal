const KEY_PATTERN = /^[0-9a-fA-F]{64}$/;

// Reads ENCRYPTION_KEY (64 hex characters = 32 bytes) for AES-256-GCM.
// The key itself is never included in error messages.
export function getEncryptionKey(): Buffer {
  const raw = (process.env.ENCRYPTION_KEY ?? "").trim();
  if (!raw) {
    throw new Error("ENCRYPTION_KEY is not set. Generate one with: openssl rand -hex 32");
  }
  if (!KEY_PATTERN.test(raw)) {
    throw new Error("ENCRYPTION_KEY must be 64 hex characters (32 bytes). Generate one with: openssl rand -hex 32");
  }
  return Buffer.from(raw, "hex");
}
