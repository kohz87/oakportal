// A browser or router asking for a page ahead of time (link prefetch, Chrome prerender, Next.js router prefetch). Such a
// request is not a person looking at the page, so nothing may be counted for it.
export function isPrefetchRequest(headers: Headers): boolean {
  if (headers.has("next-router-prefetch")) return true;
  const purpose = ((headers.get("sec-purpose") ?? "") + " " + (headers.get("purpose") ?? "")).toLowerCase();
  return purpose.includes("prefetch") || purpose.includes("prerender");
}
