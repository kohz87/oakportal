import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// A fresh folder under the system temp folder for one test.
export function makeScratchDir(): string {
  return mkdtempSync(join(tmpdir(), "oakbackup-test-"));
}
