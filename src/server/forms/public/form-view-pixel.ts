// One transparent pixel. The public form page loads it as an image, which lets the server count the view and set the cookie
// without any script on the page. Never cached, so every new session reaches the server.
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export function formViewPixel(setCookie?: string): Response {
  const headers = new Headers({ "content-type": "image/gif", "cache-control": "no-store, private", "content-length": String(PIXEL.length) });
  if (setCookie) headers.append("set-cookie", setCookie);
  return new Response(new Uint8Array(PIXEL), { status: 200, headers });
}
