import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import type { Converter, WordStyle } from "./convert-types";
import { WORD_SPACING, wordSpacing, type WordSpacing } from "./word-spacing";

// How one paragraph is set in Word: as the file says, then its table's style, its own style and its own properties, the last one winning. list: what a list says of the place of its lines. For one this very
// paragraph names (direct) that comes between the two last; for one of its style only where the style says nothing itself. known: whether the file says anything about
// its spacing; a file without styles does not, and the paragraph takes the house's then.
export function paragraphSpacing(cx: Converter, properties: Element | undefined, style: WordStyle | undefined, inCell: boolean, list?: Element, direct = true): { spacing: WordSpacing; known: boolean } {
  if (!cx.defaults) return { spacing: wordSpacing(properties, list ? wordSpacing(list, WORD_SPACING) : WORD_SPACING), known: childNamed(properties, "w:spacing") !== undefined };
  const file = cx.defaults.spacing;
  const own = style?.spacing ?? file;
  const table = (inCell && cx.styles.get(cx.tableStyle)?.spacing) || file;
  // What the paragraph's style leaves as the file has it, the style of the table may set.
  const under: WordSpacing = {
    ...own,
    before: own.before === file.before ? table.before : own.before,
    after: own.after === file.after ? table.after : own.after,
    ...(own.line === file.line && own.rule === file.rule ? { line: table.line, rule: table.rule } : { line: own.line, rule: own.rule }),
    ...(own.align === file.align ? { align: table.align } : {}),
  };
  const spacing = wordSpacing(properties, list && (direct || (under.left === file.left && under.first === file.first)) ? wordSpacing(list, under) : under);
  return { spacing, known: true };
}
