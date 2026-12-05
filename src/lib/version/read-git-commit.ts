import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

export interface GitCommit {
  full: string;
  short: string;
}

export type RunGit = (cwd: string) => string;

const FULL_HASH = /^[0-9a-f]{40}$/;

// What git says about the checkout's own current commit (git rev-parse HEAD, run with an argument list, never a shell).
// Null when there is no .git folder here, git is not installed, or the answer is not a commit id.
export function readGitCommit(
  cwd: string,
  run: RunGit = (dir) => execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }),
): GitCommit | null {
  if (!existsSync(join(cwd, ".git"))) return null;
  try {
    const full = run(cwd).trim().toLowerCase();
    return FULL_HASH.test(full) ? { full, short: full.slice(0, 7) } : null;
  } catch {
    return null;
  }
}
