import { parseDocument } from "htmlparser2";
import { LINK_CODE } from "../placeholder-token";
import { MISSING_NOTICE } from "./link-notice";

const INLINE: ReadonlySet<string> = new Set(["a", "b", "code", "em", "font", "i", "mark", "s", "small", "span", "strong", "sub", "sup", "u"]);
const UNSEEN: ReadonlySet<string> = new Set(["head", "script", "style", "title"]);

type DomNode = ReturnType<typeof parseDocument>["children"][number];

// The sections a document's printed HTML misses, each once: its reference name (key) and what stands there in its place (text), which is a notice, or in documents made before 27 Dec 2026 the code itself; then after says which words
// stand before it. Read from the words, because the editor may put marks in them; one somebody took out or wrote over no longer counts. New documents never have one (find-missing-sections.ts), unless somebody types it.
export function findMissingNotices(html: string): { key: string; text: string; after?: string }[] {
  if (!html.includes("missing") && !html.includes("{")) return [];
  // The words that print, without the page's own style, line by line: no code goes on from one paragraph into the next.
  const read = (nodes: readonly DomNode[]): string => nodes.map((node) => ("data" in node ? (node.type === "text" ? node.data : "") : "children" in node && !("name" in node && UNSEEN.has(node.name)) ? ("name" in node && INLINE.has(node.name) ? read(node.children) : "\n" + read(node.children) + "\n") : "")).join("");
  const words = read(parseDocument(html).children);
  const notices = [...words.matchAll(MISSING_NOTICE)].map(([text, key]) => ({ key: key!, text }));
  const codes = [...words.matchAll(LINK_CODE)].map(({ index, 0: text, 1: key }) => ({ key: key!.trim(), text, after: words.slice(Math.max(0, index - 200), index).replace(/\s+/g, " ").trim().slice(-60).trim() }));
  const found = [...notices, ...codes];
  return found.filter(({ key }, at) => found.findIndex((one) => one.key === key) === at);
}
