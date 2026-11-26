import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { downloadMac } from "./download-mac";

// Completion mail links to the signed PDF stay valid for a week.
export const DOWNLOAD_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// A time-limited link to one issued PDF: <base>/verify/<certificate id>/download?a=<artifact>&x=<expiry>&s=<signature>.
// The signature binds the artifact and the expiry, so the link cannot be changed to another file or extended.
export function buildDownloadUrl(base: string, certificateId: string, artifactId: string, nowMs: number): string {
  const expiresAtSec = Math.floor((nowMs + DOWNLOAD_TTL_MS) / 1000);
  const sig = downloadMac(getEncryptionKey(), artifactId, expiresAtSec);
  const query = "a=" + encodeURIComponent(artifactId) + "&x=" + expiresAtSec + "&s=" + sig;
  return base.replace(/\/+$/, "") + "/verify/" + encodeURIComponent(certificateId) + "/download?" + query;
}
