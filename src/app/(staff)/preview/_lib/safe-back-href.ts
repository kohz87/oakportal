import { safeNextPath } from "@/app/(staff)/_shared/safe-next-path";

// Where the preview's Back button goes: the page that opened it, when that is a path inside the portal. Anything
// else (another site, a protocol-relative address, a path with a tab or newline in it) falls back to the given page.
export function safeBackHref(raw: string | string[] | undefined, fallback: string): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const safe = safeNextPath(value);
  return value && safe === value ? safe : fallback;
}
