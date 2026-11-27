import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RELATIVE = path.join("src", "server", "vault", "financial", "merge-worker.mjs");

// Finds merge-worker.mjs. The worker is plain JavaScript that Next does not bundle, so it is read from the source tree:
// first next to this module, then in the app root found by walking up from this module's location (this also covers the
// built output under .next), and last relative to the working directory. It does not depend on where the server was started.
export function resolveMergeWorkerPath(moduleUrl: string = import.meta.url, cwd: string = process.cwd()): string {
  const starts: string[] = [];
  if (moduleUrl.startsWith("file:")) starts.push(path.dirname(fileURLToPath(moduleUrl)));
  const beside = starts.map((dir) => path.join(dir, "merge-worker.mjs")).find((file) => existsSync(file));
  if (beside) return beside;
  let dir: string | undefined = starts[0];
  while (dir !== undefined) {
    const candidate = path.join(dir, RELATIVE);
    if (existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    dir = parent === dir ? undefined : parent;
  }
  const fromCwd = path.join(cwd, RELATIVE);
  if (existsSync(fromCwd)) return fromCwd;
  throw new Error("merge-worker.mjs was not found (looked beside the module, in its parent folders and under " + cwd + ").");
}
