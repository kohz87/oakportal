// The one answer for every download link that cannot be served: the page that says what happened and how to get a fresh
// copy. Never cached and sends no referrer.
export function linkNotWorking(): Response {
  return new Response(null, {
    status: 303,
    headers: { Location: "/verify/link-not-working", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}
