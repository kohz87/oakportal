import { allowLinkPost } from "../_lib/allow-link-post";
import { loadLinkContext } from "../_lib/load-link-context";
import { refreshedAccessHeaders } from "../_lib/refreshed-access-headers";

// Sent now and then by the open signing form so the code session does not lapse while the signer is still reading.
// Answers 204 with a fresh cookie when the code was passed, and 204 with nothing otherwise; it reveals nothing else.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  if (!link || !(await allowLinkPost(token, request.headers))) return new Response(null, { status: 204 });
  return new Response(null, { status: 204, headers: refreshedAccessHeaders(token, link) });
}
