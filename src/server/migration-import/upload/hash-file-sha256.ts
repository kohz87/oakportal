import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";

// SHA-256 of a file, read in chunks so a large backup never sits in memory.
export async function hashFileSha256(path: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk as Buffer);
  }
  return hash.digest("hex");
}
