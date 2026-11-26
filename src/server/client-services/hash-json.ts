import { createHash } from "node:crypto";

// SHA-256 of a JSON value, for evaluation and configuration hashes.
export function hashJson(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
