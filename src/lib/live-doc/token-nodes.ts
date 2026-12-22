import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { fieldAttrsSchema, OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { LIVE_MARK_TYPES, LIVE_NODE_TYPES } from "./live-node-types";

// A template node as a live document holds it: each {{field}} becomes a live field with the marks of its text. What the live editor does not
// know is left out the way the renderer leaves it out: a mark is dropped, a node gives way to what is in it.
export function tokenNodes(node: TiptapNode, attrsOf: (key: string) => FieldAttrs): TiptapNode[] {
  const content = node.content?.flatMap((child) => tokenNodes(child, attrsOf));
  if (!LIVE_NODE_TYPES.has(node.type)) return content ?? [];
  const marks = node.marks?.filter((mark) => LIVE_MARK_TYPES.has(mark.type));
  const kept = marks?.length ? { marks } : {};
  if (node.type !== "text") return [{ type: node.type, ...(node.attrs ? { attrs: node.attrs } : {}), ...(content ? { content } : {}), ...kept }];
  const raw = node.text ?? "";
  const out: TiptapNode[] = [];
  let last = 0;
  const addText = (to: number) => {
    if (to > last) out.push({ type: "text", text: raw.slice(last, to), ...kept });
  };
  for (const match of raw.matchAll(FIELD_TOKEN)) {
    const attrs = attrsOf(match[1]!);
    // A name too long to be a key stays text.
    if (!fieldAttrsSchema.safeParse(attrs).success) continue;
    addText(match.index);
    out.push({ type: OAK_FIELD, attrs, ...kept });
    last = match.index + match[0].length;
  }
  addText(raw.length);
  return out;
}
