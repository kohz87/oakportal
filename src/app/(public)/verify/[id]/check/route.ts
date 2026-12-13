import { readCappedForm } from "@/lib/http/read-capped-form";
import { MAX_STORED_FILE_BYTES } from "@/lib/storage/store-file-schema";
import { detectUploadType } from "@/lib/uploads/detect-upload-type";
import { isCertificateId } from "@/server/esigning/public/certificate-id";
import { checkUploadedPdf } from "@/server/esigning/public/check-uploaded-pdf";
import { certificateCtx } from "@/server/esigning/public/public-ctx-for-certificate";
import { resolveCertificateById } from "@/server/esigning/public/resolve-certificate-by-id";
import { allowCheckPost } from "./_lib/allow-check-post";

// Hash check: the uploaded PDF is compared with the signed copies on the certificate. The file is never stored.
// Order: certificate id, then rate limit, then the body (Content-Length required, 50 MB cap, counted while streaming).
// 50 MB, the largest file we store: a signed copy with the certificate at the end can be larger than the 25 MB upload limit.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const base = "/verify/" + encodeURIComponent(id);
  const back = (check: string) => new Response(null, { status: 303, headers: { Location: base + "?check=" + check } });
  if (!isCertificateId(id)) return new Response(null, { status: 404 });
  const link = await resolveCertificateById(id);
  if (!link) return new Response(null, { status: 404 });
  if (!(await allowCheckPost(id))) return back("none");
  const body = await readCappedForm(request, MAX_STORED_FILE_BYTES);
  if (!body.ok) return new Response(null, { status: body.status });
  let bytes: Uint8Array;
  try {
    const entry = body.form.get("file");
    if (!(entry instanceof File) || entry.size === 0 || entry.size > MAX_STORED_FILE_BYTES) return back("invalid");
    bytes = new Uint8Array(await entry.arrayBuffer());
    if ((await detectUploadType(bytes)) !== "application/pdf") return back("invalid");
  } catch {
    return back("invalid");
  }
  const result = await checkUploadedPdf(certificateCtx(link.workspaceId, link.envelopeId), bytes);
  return back(result.matched ? "match" : "nomatch");
}
