import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { findWordNotice } from "./find-word-notice";

// Why text kept as the wording of a scope of work cannot print as it is, or null when it can. Only the details of its service are filled in there ({{service.…}}), so a condition,
// a repeating part or another section named in it would print as its code. Saved text writes the ">" of {{> name}} as "&gt;".
export function scopeTextProblem(html: string): string | null {
  if (findWordNotice(html) !== null) return "Part of its wording is still a Word file from Oakcloud.";
  if (isBlankHtml(html)) return "It has no wording.";
  const words = html.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#0*160;/g, " ");
  if (/\{\{\s*(?:>|&gt;|&#0*62;|&#x0*3e;)/i.test(words)) return "Its wording names another section, which a scope of work cannot take in.";
  return /\{\{\s*(?:[#/^]|else\b)/.test(words) ? "Its wording holds a condition or a repeating part, which a scope of work cannot take in." : null;
}
