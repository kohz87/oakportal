import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import type { Converter, WordStyle } from "./convert-types";
import { WORD_SPACING, wordSpacing } from "./word-spacing";

// The spacing one paragraph has in Word: the file's, then its table's style, its own style and its own properties, the last one winning. Null when the
// file has no styles and the paragraph says nothing: it takes the house's then.
export function paragraphSpacing(cx: Converter, properties: Element | undefined, style: WordStyle | undefined, inCell: boolean) {
  if (!cx.defaults) return childNamed(properties, "w:spacing") ? wordSpacing(properties, WORD_SPACING) : null;
  const file = cx.defaults.spacing;
  const own = style?.spacing ?? file;
  const table = (inCell && cx.styles.get(cx.tableStyle)?.spacing) || file;
  // What the paragraph's style leaves as the file has it, the style of the table may set.
  return wordSpacing(properties, {
    before: own.before === file.before ? table.before : own.before,
    after: own.after === file.after ? table.after : own.after,
    ...(own.line === file.line && own.rule === file.rule ? { line: table.line, rule: table.rule } : { line: own.line, rule: own.rule }),
  });
}
