import { segments } from "./segments";

/** Number of literal (non-bracket) segments when the pattern matches, otherwise null. */
export function matchScore(pattern: string, pathname: string): number | null {
  const pat = segments(pattern);
  const got = segments(pathname);
  if (pat.length !== got.length) return null;
  let literals = 0;
  for (let i = 0; i < pat.length; i++) {
    const seg = pat[i] ?? "";
    if (seg.startsWith("[") && seg.endsWith("]")) continue;
    if (seg !== got[i]) return null;
    literals++;
  }
  return literals;
}
