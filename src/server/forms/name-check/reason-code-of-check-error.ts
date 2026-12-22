// The reason shown when the register could not be read. A statement timeout is a timeout; anything else is "not reached".
// The message is read here only to tell the two apart and is never logged or returned.
export function reasonCodeOfCheckError(err: unknown): "CHECK_TIMED_OUT" | "CHECK_UNAVAILABLE" {
  const message = err instanceof Error ? err.message : "";
  return /statement timeout/i.test(message) ? "CHECK_TIMED_OUT" : "CHECK_UNAVAILABLE";
}
