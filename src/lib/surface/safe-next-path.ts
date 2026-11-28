// A same-site path to redirect to, or "/" for anything else (another site, a protocol-relative address, any backslash,
// a control character). The one redirect-safety rule for sign-in and for the staff pages.
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\") || /[\x00-\x1f]/.test(raw)) return "/";
  return raw;
}
