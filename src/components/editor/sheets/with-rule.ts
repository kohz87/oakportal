import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The text of an editor with the mark that says how its sizes print (letter-rule.ts), which the editor leaves out and a save puts back (stamp-letter.ts).
export function withRule(doc: TiptapNode, follows: boolean): TiptapNode {
  return { ...doc, attrs: { ...doc.attrs, letter: follows ? "now" : "kept" } };
}
