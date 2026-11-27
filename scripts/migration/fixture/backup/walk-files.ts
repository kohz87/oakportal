import { readdirSync } from "node:fs";
import { join } from "node:path";

// Every file under root, as absolute paths, in sorted order.
export function walkFiles(root: string, relative = ""): string[] {
  const found: string[] = [];
  const entries = readdirSync(join(root, relative), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const entry of entries) {
    const next = relative === "" ? entry.name : relative + "/" + entry.name;
    if (entry.isDirectory()) found.push(...walkFiles(root, next));
    else if (entry.isFile()) found.push(next);
  }
  return found;
}
