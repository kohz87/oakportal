import { readUploadFile } from "@/lib/uploads/read-upload-file";
import { readCappedForm } from "@/lib/http/read-capped-form";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";
import { isCertificateId } from "@/server/esigning/public/certificate-id";
import { checkUploadedPdf } from "@/server/esigning/public/check-uploaded-pdf";
import { certificateCtx } from "@/server/esigning/public/public-ctx-for-certificate";
import { resolveCertificateById } from "@/server/esigning/public/resolve-certificate-by-id";
import { allowCheckPost } from "./_lib/allow-check-post";

// Hash check: the uploaded PDF is compared with the signed copies on the certificate. The file is never stored.
// Order: certificate id, then rate limit, then the body (Content-Length required, 25 MB cap, counted while streaming).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const base = "/verify/" + encodeURIComponent(id);
  const back = (check: string) => new Response(null, { status: 303, headers: { Location: base + "?check=" + check } });
  if (!isCertificateId(id)) return new Response(null, { status: 404 });
  const link = await resolveCertificateById(id);
  if (!link) return new Response(null, { status: 404 });
  if (!(await allowCheckPost(id))) return back("none");
  const body = await readCappedForm(request, MAX_UPLOAD_BYTES);
  if (!body.ok) return new Response(null, { status: body.status });
  let bytes: Uint8Array;
  try {
    const file = await readUploadFile(body.form.get("file"));
    if (file.type !== "application/pdf") return back("invalid");
    bytes = file.bytes;
  } catch {
    return back("invalid");
  }
  const result = await checkUploadedPdf(certificateCtx(link.workspaceId, link.envelopeId), bytes);
  return back(result.matched ? "match" : "nomatch");
}
