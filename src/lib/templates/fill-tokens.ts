import { mayBeEmpty } from "./empty-details/may-be-empty";
import { escapeHtml } from "./escape-html";
import type { FieldLook } from "./field-look/field-look-types";
import { printFieldLook } from "./field-look/print-field-look";
import { FIELD_TOKEN } from "./placeholder-token";
import { formatTokenValue } from "./format-token-value";
import { lookupPath } from "./lookup-path";
import type { TemplateScope } from "./render-types";

// Escapes the text and fills in its field tokens. A missing value shows the token in a marker, or the name of the field in a made document,
// so the gap is visible in the preview and the PDF. A value of several lines (an address) keeps its lines. following is the text after this one.
// look: how the fields in it print their values. A detail of a listed person that may be empty prints nothing.
export function fillTokens(raw: string, scope: TemplateScope, following = "", look: FieldLook | null = null): string {
  let out = "";
  let last = 0;
  for (const match of raw.matchAll(FIELD_TOKEN)) {
    const start = match.index ?? 0;
    const key = match[1] ?? "";
    out += escapeHtml(raw.slice(last, start));
    const valueOf = (name: string) => formatTokenValue(lookupPath(scope, name));
    const isHidden = scope.emptyDetails && Object.hasOwn(scope.aliases, key.split(".")[0]!) && mayBeEmpty(key, (name) => valueOf(name) ?? "");
    const found = valueOf(key) ?? (isHidden ? "" : null);
    last = start + match[0].length;
    // A value ending in "." right before the sentence's own full stop would print "..": the sentence keeps one.
    const text = found === null ? null : printFieldLook(found, look, raw.slice(last) || following);
    out += text === null ? '<span class="tpl-missing">' + escapeHtml(scope.labelOf?.(key) ?? "{{" + key + "}}") + "</span>" : escapeHtml(text).replace(/\r\n?|\n/g, "<br>");
  }
  return out + escapeHtml(raw.slice(last));
}
