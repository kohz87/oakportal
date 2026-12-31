import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { throwIfStopped } from "./throw-if-stopped";

// Opens a page of Sentroweb.
export async function goTo({ page, settings, timeouts }: SentrowebTab, path: string, signal?: AbortSignal): Promise<void> {
  throwIfStopped(signal);
  try {
    await page.goto(new URL(path, settings.baseUrl).toString(), { waitUntil: "domcontentloaded", timeout: timeouts.stepMs });
  } catch {
    throwIfStopped(signal);
    throw new SentrowebError("TIMEOUT");
  }
}
