import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";

// Headers for the signed PDF: an attachment that browsers do not sniff, cache or send a referrer for.
export function downloadHeaders(name: string, byteLength: number): Record<string, string> {
  return {
    "Content-Type": "application/pdf",
    "Content-Length": String(byteLength),
    "Content-Disposition": `attachment; filename="${sanitizeFileName(name)}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
  };
}
