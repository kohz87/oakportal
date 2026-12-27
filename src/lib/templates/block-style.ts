import { blockLookOf } from "./block-look/block-look-of";
import type { BlockLook } from "./block-look/block-look-types";
import { lookStyle } from "./block-look/look-style";
import { roundPoints } from "./block-look/round-points";
import { PLACE_PROPERTY } from "./sheets/place-property";
import { MAX_NUMBER_LEVEL, NUMBER_STEP_PT } from "./numbering/number-styles";
import { hangsNumber } from "./numbering/hangs-number";
import type { RenderContext } from "./render-types";
import { OAK_SIGNATURE, type SignatureAttrs } from "./sections/oak-node-schemas";
import { textAlignOf } from "./text-align-of";
import type { TiptapNode } from "./tiptap-types";

// Inline style of a block: its text alignment, how far it is moved in under a number, the page break before it, and that a signature block stays whole, with
// the typed name under it when it prints no name itself, and the spacing and lines of its own. Nothing when it has none.
export function blockStyle(node: TiptapNode, ctx: RenderContext): string {
  const align = textAlignOf(node);
  const mark = ctx.numbers.marks.get(node);
  const own = blockLookOf(node);
  // Text under a number that has a place of its own is not moved in with it.
  const isPlaced = own?.kind === "paragraph" && own.look.left !== undefined && !mark?.label;
  const moved = mark && !isPlaced && (hangsNumber(node) || !mark.label) ? NUMBER_STEP_PT * Math.min(mark.level, MAX_NUMBER_LEVEL) : null;
  // The place of a numbered clause is its number's: a paragraph's own is not used there, and a table's counts from it.
  const placed: BlockLook | null = moved === null || !own ? own : own.kind === "table" ? { kind: "table", look: { ...own.look, left: roundPoints(own.look.left + moved) } } : own.kind === "paragraph" ? { kind: "paragraph", look: { ...own.look, left: undefined, first: undefined } } : own;
  const signature = node.type === OAK_SIGNATURE ? (node.attrs as SignatureAttrs) : null;
  // A line to sign on that is set as in its Word file goes over to a page as it does there.
  const isLine = Boolean(signature?.place) && signature?.fields.join() === "signature";
  const styles = [
    node.at === undefined ? "" : PLACE_PROPERTY + ":" + node.at,
    align ? "text-align:" + align : "",
    moved !== null && own?.kind !== "table" ? "margin-left:" + moved + "pt" : "",
    mark?.label && hangsNumber(node) ? "text-indent:-" + NUMBER_STEP_PT + "pt" : "",
    signature && !isLine ? "break-inside:avoid" : "",
    signature && !isLine && signature.fields.join() === "signature" ? "break-after:avoid" : "",
    ctx.pageBreaks.has(node) ? "break-before:page" : "",
    placed ? lookStyle(placed) : "",
  ].filter(Boolean);
  return styles.length > 0 ? ' style="' + styles.join(";") + '"' : "";
}
