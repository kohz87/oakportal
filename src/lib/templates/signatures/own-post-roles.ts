import { OAK_SIGNATURE, type SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { SIGNS_AS } from "./signs-as";

// A block of a section as it prints, once the standard clauses are written out: in a section printed for each director, a signature block that says "Director", as every new one does, says the post each of them really holds ("Nominee director").
// For somebody without one it is a detail like any other: it prints nothing where empty details do, else the document asks for it. Anything else somebody wrote there prints as written. A template keeps its own words; this is how they are read when it prints or a document is made.
export function ownPostRoles(node: TiptapNode, repeat: SectionRepeat | null | undefined): TiptapNode {
  if (repeat !== "directors") return node;
  if (node.type !== OAK_SIGNATURE) return node.content ? { ...node, content: node.content.map((one) => ownPostRoles(one, repeat)) } : node;
  return String(node.attrs?.role ?? "").trim() === SIGNS_AS.directors ? { ...node, attrs: { ...node.attrs, role: "{{director.role}}" } } : node;
}
