// The failure code: one of Score's known codes (its own error.code, or a code for the HTTP status). Free text from the
// remote end is never kept, so an unknown value becomes a code for the status.
const BY_STATUS: Record<number, string> = {
  401: "unauthorized",
  404: "not_found",
  410: "deleted",
  413: "too_large",
  415: "not_json",
  429: "rate_limited",
  503: "not_ready",
};

const KNOWN_CODES = new Set([...Object.values(BY_STATUS), "trigger_busy", "unexpected"]);

export function scoreFailureCode(status: number, body: Record<string, unknown> | null): string {
  const error = body?.error;
  const sent =
    error && typeof error === "object" && typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : typeof error === "string"
        ? error
        : null;
  if (sent !== null && KNOWN_CODES.has(sent)) return sent;
  return BY_STATUS[status] ?? "unexpected";
}
