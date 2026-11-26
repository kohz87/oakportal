// Only same-site relative paths may be used after sign-in. Anything else falls back to "/".
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  if (/[\x00-\x1f]/.test(raw)) return "/";
  return raw;
}
