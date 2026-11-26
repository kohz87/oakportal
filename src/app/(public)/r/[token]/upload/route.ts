import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";
import { runClientUpload } from "@/server/requests/public/run-client-upload";

type RouteContext = { params: Promise<{ token: string }> };

// Room for the form fields around the file, on top of the file itself.
const FORM_ALLOWANCE_BYTES = 64 * 1024;

// Plain multipart post from a request page. Answers 303 back to that page, so the browser reloads it with a notice.
// A declared body larger than the file limit is refused before it is read.
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { token } = await params;
  const base = "/r/" + encodeURIComponent(token);
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_UPLOAD_BYTES + FORM_ALLOWANCE_BYTES) {
    return new Response(null, { status: 303, headers: { Location: base + "?msg=invalid" } });
  }
  const form = await request.formData().catch(() => null);
  const target = form ? await runClientUpload(token, form) : base + "?msg=invalid";
  return new Response(null, { status: 303, headers: { Location: target } });
}
