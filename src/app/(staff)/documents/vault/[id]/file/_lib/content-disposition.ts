// Content-Disposition with an ASCII fallback name and the UTF-8 name (RFC 5987). Quotes and backslashes never reach the header.
export function contentDisposition(disposition: "inline" | "attachment", fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "file";
  const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase());
  return disposition + '; filename="' + ascii + "\"; filename*=UTF-8''" + encoded;
}
