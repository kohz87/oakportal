// The upload comes from this site's own page. Browsers always send Sec-Fetch-Site; anything but same-origin is refused.
export function isSameOriginRequest(headers: Headers): boolean {
  return headers.get("sec-fetch-site") === "same-origin";
}
