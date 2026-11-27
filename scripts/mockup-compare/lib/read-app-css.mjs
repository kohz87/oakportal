import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { APP_STYLE_DIR } from "./constants.mjs";

// Oakportal's design tokens live in src/styles/tokens.css.
export async function readAppCss() {
  return readFile(join(APP_STYLE_DIR, "tokens.css"), "utf8");
}
