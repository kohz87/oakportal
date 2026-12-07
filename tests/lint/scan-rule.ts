import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { LintRule } from "./violation";
import { listSourceFiles } from "./list-source-files";

// Runs a rule on every file under the given folders that keep() accepts, and returns one "path:line message" text per
// violation (an empty list means the code is clean). The folders are read from the repo root (found from this file, not from
// the current directory), so the result is the same wherever vitest is started. Each test expects an empty result.
export function scanRule(rule: LintRule, folders: string[], keep: (path: string) => boolean): string[] {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  return folders
    .flatMap((folder) => listSourceFiles(root, folder, keep))
    .flatMap((path) => rule(path, readFileSync(join(root, path), "utf8")).map((hit) => path + ":" + hit.line + " " + hit.message));
}
