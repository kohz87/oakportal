const TAB = ':is([style*="--oak-look:tab"],[style*="--oak-look: tab"])';
const LINE = "max(1px,.07em) solid";

// The rules that draw the line under an underlined tab and through a struck one, over its whole width: a browser draws none on an empty place by itself. An empty box stands on the line of the words, so it is moved to where the line of the words
// beside it is, no thinner than Chrome prints a line. A browser writes the style with a space in it once the tab has its width. Nothing for a page without such a tab. The editors have the same rules (templates.css).
export function tabPageCss(bodyHtml: string): string {
  const has = (tag: string) => new RegExp("<" + tag + ">(?:<(?!/)[^>]*>)*<span style=\"--oak-look:tab;").test(bodyHtml);
  return (has("u") ? "u " + TAB + "{border-bottom:" + LINE + ";vertical-align:-.13em}" : "") + (has("s") ? "s " + TAB + "{border-bottom:" + LINE + ";vertical-align:.26em}:is(u s,s u) " + TAB + "{border-top:" + LINE + ";height:.39em;vertical-align:-.13em}" : "");
}
