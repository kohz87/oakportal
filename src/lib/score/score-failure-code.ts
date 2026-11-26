// The failure code: Score's own error.code when it sent one, else a code for the HTTP status.
const BY_STATUS: Record<number, string> = {
  401: "unauthorized",
  404: "not_found",
  410: "deleted",
  413: "too_large",
  415: "not_json",
  429: "rate_limited",
  503: "not_ready",
};

export function scoreFailureCode(status: number, body: Record<string, unknown> | null): string {
  const error = body?.error;
  if (error && typeof error === "object" && typeof (error as { code?: unknown }).code === "string") {
    return (error as { code: string }).code;
  }
  if (typeof body?.error === "string") return body.error;
  return BY_STATUS[status] ?? "unexpected";
}
