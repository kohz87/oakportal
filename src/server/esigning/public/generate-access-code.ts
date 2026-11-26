import { randomInt } from "node:crypto";

// A six-digit one-time code, zero-padded.
export function generateAccessCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}
