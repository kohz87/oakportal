// Settings shared by every e2e file. Nothing secret lives here: the password comes from CHECK_PASSWORD.
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const BASE_URL = (process.env.BASE_URL || "http://127.0.0.1:3100").replace(/\/+$/, "");
export const PUBLIC_BASE = (process.env.PUBLIC_URL || "http://127.0.0.1:3443").replace(/\/+$/, "");
export const OUT_DIR = join(ROOT, "tests", "output", "e2e");
export const CHROME = process.env.OAK_CHROME || join(homedir(), ".cache/ms-playwright/chromium-1248/chrome-linux64/chrome");
export const STEP_TIMEOUT_MS = 20000;
// One stamp per run keeps every name unique, so the run can be repeated.
export const STAMP = String(Date.now());
export const NAME = "E2E " + STAMP;
