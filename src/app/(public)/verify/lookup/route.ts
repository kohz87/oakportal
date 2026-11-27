// The plain GET form on the certificate page sends the typed ID here; it redirects to that certificate's page.
// An empty ID goes to the page for an unknown ID, which says "No certificate found" and shows the form again.
export function GET(request: Request): Response {
  const raw = new URL(request.url).searchParams.get("id") ?? "";
  const id = raw.trim().toUpperCase().slice(0, 40) || "unknown";
  return new Response(null, { status: 303, headers: { Location: "/verify/" + encodeURIComponent(id) } });
}
