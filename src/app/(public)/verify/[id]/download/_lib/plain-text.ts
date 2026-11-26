// A short plain-text response for the download route. No-store and no-referrer on every refusal too.
export function plainText(status: number, message: string, extra: Record<string, string> = {}): Response {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      ...extra,
    },
  });
}
