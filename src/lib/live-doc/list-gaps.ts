import { blockText } from "@/lib/templates/block-text";
import type { LiveDocument } from "./live-document";

// The gaps that stand in what a document prints (gap-text.ts), each once, in order. Letters may be capitals by the look of the field.
export function listGaps({ doc }: LiveDocument): string[] {
  return [...new Set((doc.content ?? []).flatMap((node) => [...blockText(node).matchAll(/\[[^[\]\n]{1,300}: fill in\]/gi)].map(([gap]) => gap)))];
}
