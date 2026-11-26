import { logger } from "@/lib/log/logger";
import type { JobLogger } from "./types";

export function childLogger(base: Record<string, unknown>): JobLogger {
  return {
    debug: (message, fields) => logger.debug(message, { ...base, ...fields }),
    info: (message, fields) => logger.info(message, { ...base, ...fields }),
    warn: (message, fields) => logger.warn(message, { ...base, ...fields }),
    error: (message, fields) => logger.error(message, { ...base, ...fields }),
  };
}
