// Prints the files and folders that may import the raw database client, read from eslint.config.mjs (the only accurate list).
// Run: node scripts/list-raw-client-files.mjs
import { readFileSync } from "node:fs";

const text = readFileSync(new URL("../eslint.config.mjs", import.meta.url), "utf8");
const off = text.indexOf('"no-restricted-imports": "off"');
const start = text.lastIndexOf("files: [", off);
if (off < 0 || start < 0) {
  console.error("No raw-client override found in eslint.config.mjs");
  process.exit(1);
}
const block = text.slice(start, off);
for (const line of block.split("\n")) {
  if (line.trim().startsWith("//")) continue;
  for (const match of line.matchAll(/"([^"]+)"/g)) console.log(match[1]);
}
