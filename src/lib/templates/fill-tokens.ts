import { escapeHtml } from "./escape-html";
import type { FieldLook } from "./field-look/field-look-types";
import { printFieldLook } from "./field-look/print-field-look";
import { FIELD_TOKEN } from "./placeholder-token";
import { formatTokenValue } from "./format-token-value";
import { lookupPath } from "./lookup-path";
import type { TemplateScope } from "./render-types";

// Escapes the text and fills in its field tokens. A missing value shows the token in a marker
// so the gap is visible in the preview and the PDF. A value of several lines (an address) keeps its lines. following is the text after this one.
// look: how the fields in it print their values.
export function fillTokens(raw: string, scope: TemplateScope, following = "", look: FieldLook | null = null): string {
  let out = "";
  let last = 0;
  for (const match of raw.matchAll(FIELD_TOKEN)) {
    const start = match.index ?? 0;
    const key = match[1] ?? "";
    out += escapeHtml(raw.slice(last, start));
    const found = formatTokenValue(lookupPath(scope, key));
    last = start + match[0].length;
    // A value ending in "." right before the sentence's own full stop would print "..": the sentence keeps one.
    const text = found === null ? null : printFieldLook(found, look, raw.slice(last) || following);
    out += text === null ? '<span class="tpl-missing">{{' + escapeHtml(key) + "}}</span>" : escapeHtml(text).replace(/\r\n?|\n/g, "<br>");
  }
  return out + escapeHtml(raw.slice(last));
}
