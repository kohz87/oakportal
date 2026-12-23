import { getSchema } from "@tiptap/core";
import { Node as ProseNode, Slice } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import { buildComposedDoc } from "@/lib/templates/compose/build-composed-doc";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { renewPastedCuts } from "./renew-pasted-cuts";

const schema = getSchema(buildEditorExtensions({ sections: true }));
const words = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const table = (cut?: number): TiptapNode => ({ type: "table", attrs: { look: { left: 0, ...(cut ? { cut } : {}) } }, content: [{ type: "tableRow", content: [{ type: "tableCell", content: [words("ZZ")] }] }] });
const cutsOf = (node: TiptapNode): number[] => [...(node.type === "table" ? [(node.attrs?.look as { cut?: number }).cut ?? 0] : []), ...(node.content ?? []).flatMap(cutsOf)];

describe("a table that was cut in pieces, copied", () => {
  const doc = ProseNode.fromJSON(schema, { type: "doc", content: [words("ZZ"), table(1), table(1), table(4)] });
  const paste = (...content: TiptapNode[]) => {
    const node = ProseNode.fromJSON(schema, { type: "doc", content });
    return cutsOf({ type: "x", content: renewPastedCuts(node.slice(0), doc).toJSON()?.content ?? [] });
  };

  it("is pasted as a table of its own, whose pieces still belong together", () => {
    expect(paste(table(1), words("ZZ"), table(1), table(4), table())).toEqual([5, 5, 6, 0]);
    expect(paste(table(9), table(1))).toEqual([10, 11]);
  });

  it("leaves everything else that is pasted as it is", () => {
    const slice = doc.slice(1, 2);
    expect(renewPastedCuts(slice, doc)).toBe(slice);
    expect(renewPastedCuts(Slice.empty, doc)).toBe(Slice.empty);
  });

  it("stays apart from another template's, and from a second copy of itself, in a template put together from parts", () => {
    const part = (source: string, piece: number, ...blocks: TiptapNode[]) => ({ source, piece, attrs: null, title: "ZZ", blocks });
    let id = 0;
    const made = buildComposedDoc([part("a", 0, table(1)), part("a", 1, table(1), table(2)), part("b", 0, table(1)), part("a", 0, table(1)), part("a", 0, table(1))], () => "s" + ++id);
    expect(cutsOf(made)).toEqual([1, 1, 2, 3, 4, 5]);
  });
});
