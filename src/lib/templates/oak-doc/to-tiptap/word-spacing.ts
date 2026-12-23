import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";

// The space above and under a paragraph and the height of its lines, as Word writes them: twentieths of a point, and for rule "auto" 240 to a single line.
export type WordSpacing = { before: number; after: number; line: number; rule: string };

// What Word gives a paragraph when nothing in the file says otherwise.
export const WORD_SPACING: WordSpacing = { before: 0, after: 0, line: 240, rule: "auto" };

// The spacing a paragraph's or style's own properties give, over what it has already.
export function wordSpacing(properties: Element | undefined, inherited: WordSpacing): WordSpacing {
  const own = childNamed(properties, "w:spacing")?.attribs ?? {};
  const number = (name: string, before: number) => (own[name] !== undefined && Number.isFinite(Number(own[name])) ? Number(own[name]) : before);
  return { before: number("w:before", inherited.before), after: number("w:after", inherited.after), line: number("w:line", inherited.line), rule: own["w:lineRule"] ?? inherited.rule };
}
