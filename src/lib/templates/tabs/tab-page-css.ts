// The rule that draws the line under an underlined tab, over its whole width: a browser underlines no empty place by itself. An empty box stands on the line of the words, so it is moved down to where the line under the words
// beside it is, no thinner than Chrome prints a line. A browser writes the style with a space in it once the tab has its width. Nothing for a page without such a tab. The editors have the same rule (templates.css).
export function tabPageCss(bodyHtml: string): string {
  return /<u>(?:<(?!\/)[^>]*>)*<span style="--oak-look:tab;/.test(bodyHtml) ? 'u :is([style*="--oak-look:tab"],[style*="--oak-look: tab"]){border-bottom:max(1px,.07em) solid;vertical-align:-.13em}' : "";
}
