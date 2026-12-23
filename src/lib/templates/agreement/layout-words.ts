import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

const PIECES = /(\{\{[^{}]*\}\})/;

// The fixed words of an agreement block's layout ("Amount", "Statement of Work: "), in order. change gives a word's new text by its number, and prints
// is then the block with it. Braces are left out of what somebody types: they mark the places that are filled in.
export function layoutWords(prints: AgreementPrints, change?: { index: number; text: string }): { words: string[]; prints: AgreementPrints } {
  const words: string[] = [];
  const walk = (node: TiptapNode): TiptapNode[] => {
    if (node.type !== "text") return [node.content ? { ...node, content: node.content.flatMap(walk) } : node];
    const text = (node.text ?? "")
      .split(PIECES)
      .map((piece) => {
        if (piece.trim() === "" || PIECES.test(piece)) return piece;
        words.push(piece);
        return change?.index === words.length - 1 ? change.text.replace(/[{}]/g, "") : piece;
      })
      .join("");
    return text === "" ? [] : [{ ...node, text }];
  };
  if (prints.part === "fees" && prints.rows) return { words, prints: { ...prints, rows: prints.rows.map(({ part, row }) => ({ part, row: walk(row)[0]! })) } };
  if (prints.part === "companies" && prints.lines) return { words, prints: { ...prints, lines: prints.lines.flatMap(walk) } };
  return { words, prints };
}
