import { join } from "node:path";
import { OUT_DIR } from "./constants.mjs";
import { concretePath } from "./concrete-path.mjs";

export function screenshotFile(width, path) {
  const rel = concretePath(path).replace(/^\/+|\/+$/g, "") || "index";
  return join(OUT_DIR, String(width), rel + ".png");
}
