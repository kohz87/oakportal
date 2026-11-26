const KEY_PATTERN = /^[0-9a-fA-F]{64}$/;
const ALL_ZERO_PATTERN = /^0{64}$/;
// The placeholder in .env.example.
const EXAMPLE_PLACEHOLDER = "generate-with-openssl-rand-hex-32";

// Reads ENCRYPTION_KEY (64 hex characters = 32 bytes) for AES-256-GCM.
// The key itself is never included in error messages.
export function getEncryptionKey(): Buffer {
  const raw = (process.env.ENCRYPTION_KEY ?? "").trim();
  if (!raw) {
    throw new Error("ENCRYPTION_KEY is not set. Generate one with: openssl rand -hex 32");
  }
  if (raw === EXAMPLE_PLACEHOLDER) {
    throw new Error("ENCRYPTION_KEY is still the .env.example placeholder. Generate one with: openssl rand -hex 32");
  }
  if (!KEY_PATTERN.test(raw)) {
    throw new Error("ENCRYPTION_KEY must be 64 hex characters (32 bytes). Generate one with: openssl rand -hex 32");
  }
  if (ALL_ZERO_PATTERN.test(raw)) {
    throw new Error("ENCRYPTION_KEY must not be all zeros (that is the old example value). Generate one with: openssl rand -hex 32");
  }
  return Buffer.from(raw, "hex");
}
