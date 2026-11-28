import { existsSync } from "node:fs";
import { logger } from "@/lib/log/logger";

let reported = false;

// Called when launching Chrome failed. If the binary is missing, logs one clear error per process and returns true.
export function reportChromeMissing(path: string): boolean {
  if (existsSync(path)) return false;
  if (!reported) {
    reported = true;
    logger.error("PDF generation cannot find Chrome. Set OAK_CHROME to a Chrome or Chromium binary.", { path });
  }
  return true;
}
