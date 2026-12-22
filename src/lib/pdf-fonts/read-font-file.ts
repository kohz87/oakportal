import { readFileSync } from "node:fs";
import path from "node:path";
import { fontDirCandidates } from "./font-dir-candidates";

const cache = new Map<string, Uint8Array>();

// Reads a bundled font file once per process. Throws when no candidate folder has a readable one.
export function readFontFile(name: string): Uint8Array {
  const hit = cache.get(name);
  if (hit) return hit;
  let lastError: unknown = null;
  for (const dir of fontDirCandidates()) {
    try {
      const bytes = new Uint8Array(readFileSync(path.join(dir, name)));
      cache.set(name, bytes);
      return bytes;
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error("Font file " + name + " not found or unreadable: " + (lastError instanceof Error ? lastError.message : String(lastError)));
}
