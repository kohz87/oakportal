import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";

export interface ProofFileMeta {
  name: string;
  mimeType: string;
}

// A media type is only echoed back when it is a plain type/subtype; anything else is served as bytes.
const MEDIA_TYPE = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i;

// Headers for streaming a proof file as a download that browsers will not render or sniff.
export function buildProofHeaders(file: ProofFileMeta, byteLength: number): Record<string, string> {
  const contentType = MEDIA_TYPE.test(file.mimeType) ? file.mimeType : "application/octet-stream";
  return {
    "Content-Type": contentType,
    "Content-Length": String(byteLength),
    "Content-Disposition": `attachment; filename="${sanitizeFileName(file.name)}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };
}
