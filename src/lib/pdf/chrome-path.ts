import { homedir } from "node:os";
import { join } from "node:path";

// Chromium binary used by puppeteer-core for HTML to PDF. OAK_CHROME overrides the default install path.
const DEFAULT_CHROME_PATH = join(homedir(), ".cache/ms-playwright/chromium-1248/chrome-linux64/chrome");

export function chromePath(): string {
  const fromEnv = process.env.OAK_CHROME?.trim();
  return fromEnv ? fromEnv : DEFAULT_CHROME_PATH;
}

