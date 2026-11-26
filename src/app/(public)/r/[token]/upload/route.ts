import { clientIp } from "@/lib/http/client-ip";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";
import { readLimitedForm } from "@/server/requests/public/read-limited-form";
import { runClientUpload } from "@/server/requests/public/run-client-upload";

type RouteContext = { params: Promise<{ token: string }> };

// Room for the form fields around the file, on top of the file itself.
const FORM_ALLOWANCE_BYTES = 64 * 1024;
const MAX_BODY_BYTES = MAX_UPLOAD_BYTES + FORM_ALLOWANCE_BYTES;

// Plain multipart post from a request page. Answers 303 back to that page, so the browser reloads it with a notice.
// Order: server action headers (403), a declared length within the limit (411 / 413), then runClientUpload checks the
// client address and the link before the body is read, and the body itself is counted while it streams.
// This route is outside the middleware matcher, so it makes the server action check itself.
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  if (isServerActionRequest(request.headers)) return new Response("Forbidden", { status: 403 });
  const header = request.headers.get("content-length");
  if (header === null || !/^\d+$/.test(header.trim())) return new Response("Length required", { status: 411 });
  if (Number(header) > MAX_BODY_BYTES) return new Response("Payload too large", { status: 413 });
  const { token } = await params;
  const target = await runClientUpload(token, () => readLimitedForm(request, MAX_BODY_BYTES), clientIp(request.headers));
  return new Response(null, { status: 303, headers: { Location: target } });
}
