import { escapeHtml } from "./escape-html";
import { formatTokenValue } from "./format-token-value";
import { lookupPath } from "./lookup-path";
import { FIELD_TOKEN } from "./placeholder-token";

// Fills the {{field}} tokens in stored template HTML. CONTRACT: the HTML must already have been through sanitizeTemplateHtml
// (the stored "content" column is); this function does not sanitise, and it relies on that for its guarantee below.
// Used when a template has no editor JSON.
// Only the text between tags is filled, never a tag or its attributes, so a value cannot become a link or break out of a tag.
// Values are escaped and keep their lines; a missing value stays visible as a marked token, the same way the JSON renderer shows it.
export function fillSanitisedHtmlTokens(html: string, data: Record<string, unknown>): string {
  return html
    .split(/(<[^>]*>)/)
    .map((part) =>
      part.startsWith("<")
        ? part
        : part.replace(FIELD_TOKEN, (_token, key: string) => {
            const text = formatTokenValue(lookupPath({ data, aliases: {} }, key));
            return text === null ? '<span class="tpl-missing">{{' + escapeHtml(key) + "}}</span>" : escapeHtml(text).replace(/\r\n?|\n/g, "<br>");
          }),
    )
    .join("");
}
