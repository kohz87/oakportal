import { isBlankBlock } from "@/lib/templates/is-blank-block";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter } from "./convert-types";

// Whether a block is only room between others: an empty paragraph with no line drawn over or under it. One with a line is a place to sign, or parts the text.
export function isSpareLine(cx: Pick<Converter, "formats">, node: TiptapNode): boolean {
  const spacing = cx.formats.get(node)?.spacing;
  return isBlankBlock(node) && !spacing?.over && !spacing?.under;
}
