const LIST = '[style*="--oak-hang"]>li>:first-child::before';

// The rules that draw the bullet or number of a list with a place of its own (look-css.ts), as far before its words as it says. The number stands in the first line itself, so it is on the same line and in the same
// font as the words. Nothing for a page without such a list, which stays as it always was. The editors have the same rules (templates.css).
export function listPageCss(bodyHtml: string): string {
  if (!bodyHtml.includes("--oak-hang")) return "";
  return LIST + "{display:inline-block;min-width:var(--oak-hang);margin-left:calc(-1*var(--oak-hang));text-indent:0;text-align:left;white-space:nowrap}ul" + LIST + '{content:var(--oak-mark,"•")}ol' + LIST + '{content:counter(list-item) "."}' + (bodyHtml.includes("--oak-numbers") ? 'ol[style*="--oak-numbers"]>li>:first-child::before{content:var(--oak-open) counter(list-item,var(--oak-numbers)) var(--oak-close)}' : "");
}
