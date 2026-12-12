import { contentDisposition } from "@/lib/http/content-disposition";

// Headers for a signer's file: an attachment under the name the screen shows, which browsers do not sniff, cache or send a
// referrer for.
export function fileHeaders(name: string, contentType: string, byteLength: number): Record<string, string> {
  return {
    "Content-Type": contentType,
    "Content-Length": String(byteLength),
    "Content-Disposition": contentDisposition("attachment", name),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
  };
}
