import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { AgreementToken } from "./agreement-tokens";

const TOKEN = /\{\{([^{}]*)\}\}/g;

// A copy of a piece of layout with these places filled in; the others stay. A value of several lines keeps its lines, and one that ends in a
// full stop does not double the sentence's own.
export function fillLayout(node: TiptapNode, values: Partial<Record<AgreementToken, string>>): TiptapNode {
  if (!node.content) return { ...node };
  const content = node.content.flatMap((child, index, all): TiptapNode[] => {
    if (child.type !== "text") return [fillLayout(child, values)];
    const raw = child.text ?? "";
    // One text for each place and each piece between them, so a value is never read for places itself.
    const pieces: string[] = [];
    let last = 0;
    for (const match of raw.matchAll(TOKEN)) {
      const value = Object.hasOwn(values, match[1] ?? "") ? values[match[1] as AgreementToken] : undefined;
      if (value === undefined) continue;
      const end = match.index + match[0].length;
      pieces.push(raw.slice(last, match.index), dropDoubledStop(value.replace(/\r\n?/g, "\n"), raw.slice(end) || (all[index + 1]?.text ?? "")));
      last = end;
    }
    pieces.push(raw.slice(last));
    return pieces.flatMap((piece) => piece.split("\n").flatMap((line, at): TiptapNode[] => [...(at > 0 ? [{ type: "hardBreak" }] : []), ...(line === "" ? [] : [{ ...child, text: line }])]));
  });
  return { ...node, content };
}
