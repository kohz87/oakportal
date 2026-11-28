import { SIGNING_ORIGIN, type PublicSigningRoute } from "./signing-constants";

// A GET of one document of a signing link, with an optional Cookie header.
export function getSigningDocument(route: PublicSigningRoute, token: string, docId: string, cookie?: string): Promise<Response> {
  const headers: Record<string, string> = cookie ? { cookie } : {};
  const request = new Request(SIGNING_ORIGIN + "/s/" + encodeURIComponent(token) + "/documents/" + docId + "/file", { headers });
  return route(request, { params: Promise.resolve({ token, docId }) });
}
