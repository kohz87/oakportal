// What Oakcloud put where the wording of a Word file would stand: in the section's own text, and in an agreement's copy of it. Letters only, as they are compared.
const NOTICES = ["word-nativepartial.opentheworddocumenttoedititscontent", "thisscopeofworkisawordpartialandappearsintheoakdocversionofthisagreement"];
const MARK = /data-oakdoc-(?:sow|partial)=/i;
const WHOLE = /^\s*<(div|p) data-oakdoc-(?:sow|partial)="[^"]*">(?:(?!<\/\1>)[\s\S])*<\/\1>\s*$/i;
const UNSEEN = /&nbsp;|&#0*160;|&#x0*a0;|[\s\u00ad\u200b-\u200d\u2060\ufeff]/gi;

// Whether HTML holds one of the two notices Oakcloud left for a Word file, with or without its mark: "all" when it is nothing else, "part" when there is more, null for none.
// Neither may ever print: they are no wording.
export function findWordNotice(html: string): "all" | "part" | null {
  if (WHOLE.test(html)) return "all";
  const words = html.replace(/<[^>]*>/g, "").replace(UNSEEN, "").toLowerCase();
  if (!MARK.test(html) && !NOTICES.some((notice) => words.includes(notice))) return null;
  const rest = NOTICES.reduce((left, notice) => left.split(notice).join(""), words).replace(/\./g, "");
  return rest === "" && !/<(?:img|table|hr)[\s>/]/i.test(html) ? "all" : "part";
}
