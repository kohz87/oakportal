// Where the preview's Back button goes: the page that opened it, when that is a path inside the portal. Anything
// else (another site, a protocol-relative address) falls back to the given page.
export function safeBackHref(raw: string | string[] | undefined, fallback: string): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
