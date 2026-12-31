import type { SentrowebErrorCode } from "@/lib/screening/sentroweb-error-codes";
import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { SentrowebError } from "./sentroweb-error";
import { throwIfStopped } from "./throw-if-stopped";

const POLL_MS = 150;

export interface WaitForOptions {
  ms: number;
  signal?: AbortSignal;
  /** What it means when it never comes. */
  otherwise: SentrowebErrorCode;
  searchSubmitted?: boolean;
}

// Looks again and again until there is something, and gives it.
export async function waitFor<T>(look: () => Promise<T | null | false> | T | null | false, { ms, signal, otherwise, searchSubmitted = false }: WaitForOptions): Promise<T> {
  const until = Date.now() + ms;
  for (;;) {
    throwIfStopped(signal, searchSubmitted);
    const found = await look();
    if (found) return found;
    if (Date.now() >= until) throw new SentrowebError(otherwise, { searchSubmitted });
    await sleepMs(POLL_MS);
  }
}
