import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "vitest";

// Call once at the top of a test file. Returns a maker of temporary folders, each removed when the file ends.
export function makeScratchDirs(): () => string {
  const made: string[] = [];
  afterAll(() => made.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));
  return () => {
    const dir = mkdtempSync(join(tmpdir(), "oakbackup-test-"));
    made.push(dir);
    return dir;
  };
}
