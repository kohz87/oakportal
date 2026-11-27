import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { OUT_DIR } from "./constants.mjs";
import { compareTokens } from "./compare-tokens.mjs";
import { formatTokensMd } from "./format-tokens-md.mjs";
import { parseTokenBlocks } from "./parse-token-blocks.mjs";
import { readAppCss } from "./read-app-css.mjs";
import { readMockCss } from "./read-mock-css.mjs";

// Compares the mockup's custom properties with Oakportal's tokens, writes tokens.md, and returns the counts.
export async function writeTokens() {
  const rows = compareTokens(parseTokenBlocks(await readMockCss()), parseTokenBlocks(await readAppCss()));
  await writeFile(join(OUT_DIR, "tokens.md"), formatTokensMd(rows));
  const count = (status) => rows.filter((r) => r.status === status).length;
  return { total: rows.length, same: count("same"), different: count("different"), missing: count("missing") };
}
