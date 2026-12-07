import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const ROOT = resolve(HERE, "..", "..");
export const MOCK_FILE = process.env.MOCK_FILE || join(homedir(), "oaktree/oakportal/prototype-v14/index.html");
export const APP_STYLE_DIR = join(ROOT, "src", "styles");
export const OUT_DIR = join(ROOT, "tests", "output", "mockup-compare");
export const BASE_URL = (process.env.BASE_URL || "http://127.0.0.1:3100").replace(/\/+$/, "");
// Public pages (verify) use PUBLIC_URL when the public surface is running; otherwise the staff origin serves them too.
export const PUBLIC_URL = (process.env.PUBLIC_URL || BASE_URL).replace(/\/+$/, "");
// The record-id helpers in scripts/lib/screens read BASE_URL from the environment, so it is set here first.
process.env.BASE_URL = BASE_URL;
export const WIDTHS = [1440, 768, 390];
export const STYLE_WIDTH = 1440;
export const VIEWPORT_HEIGHT = 900;
export const NAV_TIMEOUT_MS = 30000;
