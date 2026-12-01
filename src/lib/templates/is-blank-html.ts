const VISIBLE_CONTENT = /<(img|hr|table)[\s>/]/i;
// The one-line notice an Oakcloud Word template carries instead of text; it is never document content.
const NON_TEXT = /<p[^>]*data-oakdoc-template[\s\S]*?<\/p>|<(style|title)[\s\S]*?<\/\1>|<[^>]*>|&nbsp;|&#0*160;|&#x0*a0;|\xa0|\s/gi;

// True when the HTML would print as an empty page: no text, picture, rule or table once the tags are removed.
export function isBlankHtml(html: string): boolean {
  if (VISIBLE_CONTENT.test(html)) return false;
  return html.replace(NON_TEXT, "") === "";
}
