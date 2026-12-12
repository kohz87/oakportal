import { clientIp } from "@/lib/http/client-ip";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { isCertificateId } from "@/server/esigning/public/is-certificate-id";
import { readSignedDownload } from "@/server/esigning/public/read-signed-download";
import { allowDownloadGet } from "./_lib/allow-download-get";
import { downloadHeaders } from "./_lib/download-headers";
import { linkNotWorking } from "./_lib/link-not-working";
import { parseDownloadQuery } from "./_lib/parse-download-query";
import { plainText } from "./_lib/plain-text";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// Signed completion download: <base>/verify/<certificate id>/download?a=<artifact>&x=<expiry>&s=<signature>.
// Order: server action and RSC refusal, certificate id, rate limit per IP and certificate, query check, then the signed read.
// Every refusal after the rate limit is the same redirect to /verify/link-not-working, so the response never says why a
// link failed or whether the ID exists. The redirect is relative: behind a proxy, request.url is the internal address.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if (isServerActionRequest(request.headers)) return plainText(403, "Forbidden");
  const { id } = await params;
  if (!isCertificateId(id)) return linkNotWorking();
  if (!(await allowDownloadGet(clientIp(request.headers), id))) return plainText(429, "Too many requests", { "Retry-After": "3600" });
  const query = parseDownloadQuery(new URL(request.url).searchParams);
  if (!query) return linkNotWorking();
  let download: Awaited<ReturnType<typeof readSignedDownload>>;
  try {
    download = await readSignedDownload({ certificateId: id, ...query, now: new Date() });
  } catch (err) {
    logUnexpectedError("Signed download failed", err);
    return linkNotWorking();
  }
  if (!download) return linkNotWorking();
  return new Response(new Uint8Array(download.bytes), { status: 200, headers: downloadHeaders(download.name, download.bytes.byteLength) });
}
