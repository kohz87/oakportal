import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Every file under dir (a repo-relative folder, looked up from root) whose repo-relative path passes keep, in a stable order.
// node_modules and src/generated are never entered. Paths come back relative to root, with forward slashes.
export function listSourceFiles(root: string, dir: string, keep: (path: string) => boolean): string[] {
  const out: string[] = [];
  const visit = (folder: string) => {
    for (const name of readdirSync(join(root, folder)).sort()) {
      const path = folder + "/" + name;
      if (statSync(join(root, path)).isDirectory()) {
        if (name !== "node_modules" && path !== "src/generated") visit(path);
      } else if (keep(path)) {
        out.push(path);
      }
    }
  };
  visit(dir);
  return out;
}
