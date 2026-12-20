// Whether a stored information block holds only what the text editor can show: p, br, strong, b, em, i, ul, ol, li and a
// (an a with an href of http, https or mailto only), with no attributes on the others, and plain text. Anything else (a
// table, a span, a heading, an image, a style, a comment, a stray "<") means the block opens read-only with its source.
export function canEditInfoHtml(html: string): boolean {
  const ALLOWED = new Set(["p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "a"]);
  const HREF = /^\s+href\s*=\s*(?:"([^"]*)"|'([^']*)')\s*$/i;
  const SAFE_HREF = /^(https?:\/\/|mailto:)/i;
  let allowed = true;
  const rest = html.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, (_whole, slash: string, name: string, attrs: string) => {
    const tag = name.toLowerCase();
    const bare = attrs.replace(/\/\s*$/, "");
    if (!ALLOWED.has(tag)) allowed = false;
    else if (slash === "/") {
      if (bare.trim() !== "") allowed = false;
    } else if (tag === "a") {
      const match = HREF.exec(bare);
      const target = match ? (match[1] ?? match[2] ?? "") : null;
      if (target === null || !SAFE_HREF.test(target)) allowed = false;
    } else if (bare.trim() !== "") allowed = false;
    return "";
  });
  return allowed && !rest.includes("<");
}
