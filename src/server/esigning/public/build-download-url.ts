import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { downloadMac } from "./download-mac";
import { DOWNLOAD_TTL_MS } from "./download-ttl";

export { DOWNLOAD_TTL_MS };

// A time-limited link to one issued PDF: <base>/verify/<certificate id>/download?a=<artifact>&x=<expiry>&s=<signature>.
// The signature binds the artifact and the expiry, so the link cannot be changed to another file or extended.
export function buildDownloadUrl(base: string, certificateId: string, artifactId: string, nowMs: number): string {
  const expiresAtSec = Math.floor((nowMs + DOWNLOAD_TTL_MS) / 1000);
  const sig = downloadMac(getEncryptionKey(), artifactId, expiresAtSec);
  const query = "a=" + encodeURIComponent(artifactId) + "&x=" + expiresAtSec + "&s=" + sig;
  return base.replace(/\/+$/, "") + "/verify/" + encodeURIComponent(certificateId) + "/download?" + query;
}
