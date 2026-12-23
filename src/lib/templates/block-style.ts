import { MAX_NUMBER_LEVEL, NUMBER_STEP_PT } from "./numbering/number-styles";
import { hangsNumber } from "./numbering/hangs-number";
import type { RenderContext } from "./render-types";
import { OAK_SIGNATURE, type SignatureAttrs } from "./sections/oak-node-schemas";
import { textAlignOf } from "./text-align-of";
import type { TiptapNode } from "./tiptap-types";

// Inline style of a block: its text alignment, how far it is moved in under a number, the page break before it, and that a signature block stays whole, with
// the typed name under it when it prints no name itself. Nothing when it has none.
export function blockStyle(node: TiptapNode, ctx: RenderContext): string {
  const align = textAlignOf(node);
  const mark = ctx.numbers.marks.get(node);
  const styles = [
    align ? "text-align:" + align : "",
    mark && (hangsNumber(node) || !mark.label) ? "margin-left:" + NUMBER_STEP_PT * Math.min(mark.level, MAX_NUMBER_LEVEL) + "pt" : "",
    mark?.label && hangsNumber(node) ? "text-indent:-" + NUMBER_STEP_PT + "pt" : "",
    node.type === OAK_SIGNATURE ? "break-inside:avoid" : "",
    node.type === OAK_SIGNATURE && (node.attrs as SignatureAttrs).fields.join() === "signature" ? "break-after:avoid" : "",
    ctx.pageBreaks.has(node) ? "break-before:page" : "",
  ].filter(Boolean);
  return styles.length > 0 ? ' style="' + styles.join(";") + '"' : "";
}
