// The code on an error's cause, as Node's fetch reports a network failure (ECONNREFUSED, ENOTFOUND, ...); undefined when there is none.
export function causeCodeOf(err: unknown): string | undefined {
  const cause = err instanceof Error ? err.cause : undefined;
  const code = typeof cause === "object" && cause !== null ? (cause as { code?: unknown }).code : undefined;
  return typeof code === "string" ? code : undefined;
}
