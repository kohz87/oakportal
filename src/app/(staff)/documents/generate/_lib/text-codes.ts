import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The codes somebody wrote in the text itself, each with what is wrong with it. Like a blank they keep nothing from being made, but the draft can't be finalised with one (find-missing-notices.ts).
export function textCodes(doc: TiptapNode): string[] {
  return [...new Set((doc.content ?? []).flatMap(collectTextBlocks).flatMap((text) => typedCodeProblem(text) ?? []))];
}
