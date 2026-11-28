import { contentDisposition } from "@/lib/http/content-disposition";

export function fileResponse(bytes: Uint8Array, mimeType: string, name: string, inline: boolean): Response {
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": contentDisposition(inline ? "inline" : "attachment", name),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
