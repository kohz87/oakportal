import { escapeHtml } from "./escape-html";
import { FIELD_TOKEN } from "./placeholder-token";
import { formatTokenValue } from "./format-token-value";
import { lookupPath } from "./lookup-path";
import type { TemplateScope } from "./render-types";

// Escapes the text and fills in its field tokens. A missing value shows the token in a marker
// so the gap is visible in the preview and the PDF.
export function fillTokens(raw: string, scope: TemplateScope): string {
  let out = "";
  let last = 0;
  for (const match of raw.matchAll(FIELD_TOKEN)) {
    const start = match.index ?? 0;
    const key = match[1] ?? "";
    out += escapeHtml(raw.slice(last, start));
    const text = formatTokenValue(lookupPath(scope, key));
    out += text === null ? '<span class="tpl-missing">{{' + escapeHtml(key) + "}}</span>" : escapeHtml(text);
    last = start + match[0].length;
  }
  return out + escapeHtml(raw.slice(last));
}
