// A small JSON answer for the upload route. Bodies carry a short message and an id, never file content.
export function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}
