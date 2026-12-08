import { GraphError } from "@/lib/graph/graph-error";

// True when Graph says the saved place can no longer be used: 410 Gone, or a 4xx error with a sync-state code such as syncStateNotFound.
// The round then starts again from the look-back window.
// https://learn.microsoft.com/en-us/graph/delta-query-overview (410 Gone; "syncStateNotFound")
export function isExpiredDelta(err: unknown): boolean {
  if (!(err instanceof GraphError)) return false;
  return err.status === 410 || (err.status >= 400 && err.status < 500 && /^syncState|^resyncRequired/i.test(err.code ?? ""));
}
