export function fileResponse(bytes: Uint8Array, mimeType: string, name: string, inline: boolean): Response {
  const safe = name.replace(/[\r\n"\\]/g, "_");
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": (inline ? "inline" : "attachment") + '; filename="' + safe + "\"; filename*=UTF-8''" + encodeURIComponent(name),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
