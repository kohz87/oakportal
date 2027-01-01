import { SentrowebError } from "./sentroweb-error";

// Ends the step when the check was told to stop.
export function throwIfStopped(signal: AbortSignal | undefined, searchSubmitted = false): void {
  if (signal?.aborted) throw new SentrowebError("TIMEOUT", { searchSubmitted });
}
