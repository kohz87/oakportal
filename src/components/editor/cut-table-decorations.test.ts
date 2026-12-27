import { getSchema } from "@tiptap/core";
import { Node as ProseNode } from "@tiptap/pm/model";
import { expect, it } from "vitest";
import { cutTableSections } from "../../../tests/helpers/cut-table-sections";
import { cutTableDecorations } from "./cut-table-decorations";
import { buildEditorExtensions } from "./editor-extensions";

const schema = getSchema(buildEditorExtensions({ sections: true }));

it("a piece that is off does not take the frame from the last piece that prints", () => {
  const sections = cutTableSections({ id: "t", cut: 1, head: ["ZZ a", "ZZ b", "ZZ c"], row: ["ZZ d", "ZZ e", "ZZ f"], total: "ZZ g", widths: [null, null, null] });
  // What is drawn on the cells of the repeating row.
  const rowLooks = (all: typeof sections) => {
    const doc = ProseNode.fromJSON(schema, { type: "doc", content: all });
    const from = doc.child(0).nodeSize;
    return cutTableDecorations(doc).find(from, from + doc.child(1).nodeSize).map((one) => (one as unknown as { type: { attrs: { style: string } } }).type.attrs.style);
  };
  const off = sections.map((one, at) => (at === 2 ? { ...one, attrs: { ...one.attrs, use: "off" } } : one));
  expect(rowLooks(off)).toEqual(rowLooks(sections.slice(0, 2)));
  expect(rowLooks(off)).not.toEqual(rowLooks(sections));
});
