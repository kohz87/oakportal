import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readGitCommit, type RunGit } from "./read-git-commit";

// The build facts next.config.ts hands to Next as `env`, so they are fixed into the built code: the version from package.json,
// the commit that was checked out when the build ran (empty when unknown) and the build time. Plain strings only.
// No imports beyond this folder: next.config.ts loads this file.
export function makeBuildEnv(cwd: string, now: Date = new Date(), run?: RunGit): Record<string, string> {
  const pkg = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8")) as { version?: unknown };
  const commit = readGitCommit(cwd, run);
  return {
    OAK_BUILD_VERSION: typeof pkg.version === "string" ? pkg.version : "",
    OAK_BUILD_COMMIT: commit?.full ?? "",
    OAK_BUILD_TIME: now.toISOString(),
  };
}
