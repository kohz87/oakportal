import { SIGNING_ORIGIN, type PublicSigningRoute } from "./signing-constants";

// A urlencoded form post to a signing route, with Content-Length set the way the page sends it.
export function postSigningForm(
  route: PublicSigningRoute,
  token: string,
  path: string,
  fields: Record<string, string>,
  headers: Record<string, string> = {},
): Promise<Response> {
  const body = new URLSearchParams(fields).toString();
  const request = new Request(SIGNING_ORIGIN + "/s/" + encodeURIComponent(token) + path, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "content-length": String(new TextEncoder().encode(body).byteLength),
      ...headers,
    },
    body,
  });
  return route(request, { params: Promise.resolve({ token, docId: "" }) });
}
