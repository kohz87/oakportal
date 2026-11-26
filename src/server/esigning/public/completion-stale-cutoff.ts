// A run that has been PROCESSING longer than this has crashed or hung; another worker may take it over.
export const COMPLETION_STALE_MS = 15 * 60 * 1000;

// The moment before which a PROCESSING claim counts as stale.
export function completionStaleCutoff(now: Date): Date {
  return new Date(now.getTime() - COMPLETION_STALE_MS);
}
