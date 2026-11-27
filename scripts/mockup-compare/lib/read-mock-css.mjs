import { readFile } from "node:fs/promises";
import { MOCK_FILE } from "./constants.mjs";

// The mockup keeps its CSS in <style> blocks inside the one HTML file; the blocks are joined in order.
export async function readMockCss() {
  const html = await readFile(MOCK_FILE, "utf8");
  return [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
}
