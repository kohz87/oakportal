import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// First capture group of a pattern in a seed file under the app root, or "" when the file or pattern is missing.
export async function readSeedValue(relativePath, pattern) {
  try {
    const text = await readFile(fileURLToPath(new URL("../../../" + relativePath, import.meta.url)), "utf8");
    const match = pattern.exec(text);
    return match ? match[1] : "";
  } catch {
    return "";
  }
}
