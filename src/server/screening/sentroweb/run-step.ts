import { logger } from "@/lib/log/logger";
import { describeForm } from "./describe-form";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { unexpectedErrorKind } from "./unexpected-error-kind";

// Runs one step of a search before anything is confirmed. When it fails, the log says which step and how the form looked, so that a changed page can be mended without paying for another search. It always ends with a SentrowebError.
export async function runStep<T>(tab: SentrowebTab, step: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    const { isReady, recentCalls, cost } = tab.traffic;
    logger.warn("Sentroweb: a step failed before the search was confirmed", {
      step,
      ...(error instanceof SentrowebError ? { code: error.code } : { code: "UNEXPECTED_ERROR", ...unexpectedErrorKind(error) }),
      isReady,
      recentCalls,
      cost,
      form: await describeForm(tab),
    });
    throw error instanceof SentrowebError ? error : new SentrowebError("LAYOUT_CHANGED");
  }
}
