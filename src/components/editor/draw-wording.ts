import { DOMSerializer, Fragment, Node as ProseNode, type DOMOutputSpec, type Schema } from "@tiptap/pm/model";
import type { DocumentNumbers } from "@/lib/templates/numbering/numbering-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { nameFields } from "./name-fields";

// Wording of the library as the paper shows it: to read, not to change. Its fields stand under their plain names, and its numbers beside it, as everywhere in the editor.
export function drawWording(schema: Schema, blocks: readonly TiptapNode[], { marks, clauseLists }: Pick<DocumentNumbers, "marks" | "clauseLists">, names?: ReadonlyMap<string, string>): HTMLElement {
  const box = document.createElement("div");
  box.className = "tpl-linked";
  box.contentEditable = "false";
  const from = new Map<ProseNode, TiptapNode>();
  const pair = (node: ProseNode, json: TiptapNode) => {
    from.set(node, json);
    node.forEach((child, _offset, at) => json.content?.[at] && pair(child, json.content[at]));
  };
  const nodes = blocks.map((block) => {
    const node = schema.nodeFromJSON(block);
    pair(node, block);
    return node;
  });
  const { nodes: drawn, marks: looks } = DOMSerializer.fromSchema(schema);
  const numbered = (draw: (node: ProseNode) => DOMOutputSpec) => (node: ProseNode) => {
    const spec = draw(node);
    const json = from.get(node);
    const label = json && marks.get(json)?.label;
    const add: Record<string, string> = label ? { class: "tpl-num", "data-number": label } : json && clauseLists.has(json) ? { class: "tpl-clauses" } : {};
    if (!Array.isArray(spec) || !add.class) return spec;
    const [tag, second, ...rest] = spec as [string, ...unknown[]];
    const hasAttrs = typeof second === "object" && second !== null && !Array.isArray(second);
    return [tag, { ...(hasAttrs ? second : {}), ...add }, ...(hasAttrs || second === undefined ? [] : [second]), ...rest] as unknown as DOMOutputSpec;
  };
  const serializer = new DOMSerializer(Object.fromEntries(Object.entries(drawn).map(([name, draw]) => [name, numbered(draw)])), looks);
  box.append(serializer.serializeFragment(Fragment.from(nodes)));
  nameFields(box, names);
  return box;
}
