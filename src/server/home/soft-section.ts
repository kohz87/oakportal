import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { PermissionError } from "@/lib/errors";
import { emptySection } from "./empty-section";
import type { SectionResult } from "./home-item";

// Runs one Home source. A source that fails is left out and logged; it never breaks the page.
// A permission refusal is expected and is not logged.
export async function softSection(name: string, load: () => Promise<SectionResult>): Promise<SectionResult> {
  try {
    return await load();
  } catch (err) {
    if (!(err instanceof PermissionError)) {
      logger.error("home section failed", { section: name, message: errorMessage(err) });
    }
    return emptySection();
  }
}
