// Content-Disposition with an ASCII fallback name and the UTF-8 name (RFC 5987), so non-Latin-1 names (curly quotes,
// dashes, Chinese) never break the header. Quotes, backslashes and control characters never reach it.
export function contentDisposition(disposition: "inline" | "attachment", fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "file";
  // A lone surrogate (half of an emoji) would make encodeURIComponent throw, so it becomes the replacement character first.
  const wellFormed = fileName.replace(/\p{Surrogate}/gu, String.fromCharCode(0xfffd));
  const encoded = encodeURIComponent(wellFormed).replace(/['()*]/g, (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase());
  return disposition + '; filename="' + ascii + "\"; filename*=UTF-8''" + encoded;
}
