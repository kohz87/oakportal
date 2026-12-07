// Every *.test.ts file below a folder, as full paths (used by shared-worker-tests.mjs).
import { readdirSync } from "node:fs";
import { join } from "node:path";

export function listTestFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) listTestFiles(full, out);
    else if (entry.name.endsWith(".test.ts")) out.push(full);
  }
  return out;
}
