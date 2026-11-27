// True when the browser says this image or frame is not loaded by one of our own pages: another site embeds it
// (Sec-Fetch-Site is not same-origin), or it is opened as a document or script instead of an image (Sec-Fetch-Dest).
// A client that sends neither header (an old browser, a plain HTTP client) is not treated as an embed.
export function isCrossSiteEmbed(headers: Headers, expectedDest = "image"): boolean {
  const site = headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return true;
  const dest = headers.get("sec-fetch-dest");
  return dest !== null && dest !== expectedDest;
}
