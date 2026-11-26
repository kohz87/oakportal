// A same-site path to redirect to, or "/" for anything else (another site, a protocol-relative address, a backslash trick).
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\x00-\x1f]/.test(value)) return "/";
  return value;
}
