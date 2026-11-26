import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export const BASE_URL = (process.env.BASE_URL || "http://localhost:3100").replace(/\/+$/, "");
export const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/+$/, "");
export const WIDTHS = [1440, 768, 390];
export const VIEWPORT_HEIGHT = 900;
export const NAV_TIMEOUT_MS = 30000;
export const OUT_DIR = join(ROOT, "tests", "output", "screens");
