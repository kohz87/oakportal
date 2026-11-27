import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { OUT_DIR } from "./config.mjs";

export async function shot(page, label) {
  await mkdir(OUT_DIR, { recursive: true });
  const file = join(OUT_DIR, label.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + ".png");
  await page.screenshot({ path: file, fullPage: true }).catch(() => {});
  return file;
}
