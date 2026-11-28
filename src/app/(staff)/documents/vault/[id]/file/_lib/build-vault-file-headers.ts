import { isInlineMime } from "@/server/vault/is-inline-mime";
import { contentDisposition } from "@/lib/http/content-disposition";

export interface VaultFileMeta {
  name: string;
  mimeType: string;
}

// Headers for streaming a vault file. Browsers never sniff the type, and only PDFs and images are shown inline.
export function buildVaultFileHeaders(file: VaultFileMeta, byteLength: number): Record<string, string> {
  return {
    "Content-Type": file.mimeType,
    "Content-Length": String(byteLength),
    "Content-Disposition": contentDisposition(isInlineMime(file.mimeType) ? "inline" : "attachment", file.name),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };
}
