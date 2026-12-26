import { noticeLetters, WORD_NOTICES } from "./word-notices";

const MARK = /data-oakdoc-(?:sow|partial)=/i;
const WHOLE = /^\s*<(div|p) data-oakdoc-(?:sow|partial)="[^"]*">(?:(?!<\/\1>)[\s\S])*<\/\1>\s*$/i;
const SPACE = /&nbsp;|&#0*160;|&#x0*a0;/gi;

// Whether HTML holds one of the two notices Oakcloud left for a Word file, with or without its mark: "all" when it is nothing else, "part" when there is more, null for none.
// Neither may ever print: they are no wording.
export function findWordNotice(html: string): "all" | "part" | null {
  if (WHOLE.test(html)) return "all";
  const words = noticeLetters(html.replace(/<[^>]*>/g, "").replace(SPACE, ""));
  if (!MARK.test(html) && !WORD_NOTICES.some((notice) => words.includes(notice))) return null;
  const rest = WORD_NOTICES.reduce((left, notice) => left.split(notice).join(""), words).replace(/\./g, "");
  return rest === "" && !/<(?:img|table|hr)[\s>/]/i.test(html) ? "all" : "part";
}
