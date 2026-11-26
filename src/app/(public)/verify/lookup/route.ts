// The plain GET form on the certificate page sends the typed ID here; it redirects to that certificate's page.
export function GET(request: Request): Response {
  const raw = new URL(request.url).searchParams.get("id") ?? "";
  const id = raw.trim().toUpperCase().slice(0, 40);
  return new Response(null, { status: 303, headers: { Location: "/verify/" + encodeURIComponent(id) } });
}
