import fc from "fast-check";
import { getSchema } from "@tiptap/core";
import { Node as ProseNode } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import { prepareDocumentBody } from "@/server/generation/prepare-document-body";
import { NUMBER_STYLE } from "@/lib/templates/numbering/number-styles";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { numberDecorations } from "./number-decorations";
import { readKeptStyle } from "./read-kept-style";

const para = (value: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: value }] });
const list = (...items: TiptapNode[][]): TiptapNode => ({ type: "orderedList", content: items.map((content) => ({ type: "listItem", content })) });
const section = (id: string, numbered: boolean, content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, id, "required"), numbered }, content });

describe("numbers in the editor", () => {
  const schema = getSchema(buildEditorExtensions({ sections: true }));

  it("are the numbers that will be printed, each on its own line of text", () => {
    const block = fc.oneof(
      fc.constant(para("ZZ line")),
      fc.constant<TiptapNode>({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "ZZ head" }] }),
      fc.constant<TiptapNode>({ type: "bulletList", content: [{ type: "listItem", content: [para("ZZ dot"), list([para("ZZ in")])] }] }),
      fc.array(fc.boolean(), { minLength: 1, maxLength: 3 }).map((inner) => list(...inner.map((deep) => [para("ZZ item"), ...(deep ? [list([para("ZZ deep")]), para("ZZ more")] : [])]))),
    );
    const part = fc.tuple(fc.boolean(), fc.array(block, { minLength: 1, maxLength: 4 }));
    fc.assert(
      fc.property(fc.array(part, { minLength: 1, maxLength: 5 }), (parts) => {
        const json: TiptapNode = { type: "doc", content: parts.map(([numbered, blocks], i) => section("s" + i, numbered, blocks)) };
        const doc = ProseNode.fromJSON(schema, json);
        const drawn = numberDecorations(doc).decorations.flatMap((one) => {
          const label = (one as unknown as { type: { attrs: Record<string, string> } }).type.attrs["data-number"];
          return label ? [label + " " + (doc.nodeAt(one.from)?.textContent ?? "")] : [];
        });
        const printed = [...renderTemplateBody(json, {}, new Map(), "preview").matchAll(/>([^<>&]+)&nbsp;<\/span>([^<]*)</g)].map(([, label, text]) => label + " " + text);
        expect(drawn).toEqual(printed);
      }),
      { numRuns: 300 },
    );
  });
});

describe("a made document in its editor", () => {
  const schema = getSchema(buildEditorExtensions({ documentMode: true }));

  it("keeps page breaks and the place of clauses through a save, on every kind of block", () => {
    for (const name of ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "horizontalRule", "table"]) {
      const type = schema.nodes[name]!;
      const made = type.create({ newPage: true, indentPt: 72, hanging: true });
      const [, attrs] = type.spec.toDOM!(made) as unknown as [string, { style: string }];
      expect([name, readKeptStyle(attrs.style)]).toEqual([name, { newPage: true, indentPt: 72, hanging: true }]);
    }
    const line = '<p style="margin-left:72pt;text-indent:-36pt;break-before:page"><span style="' + NUMBER_STYLE + '">(a)</span>ZZ</p>';
    expect(prepareDocumentBody(line)).toBe(line);
    expect(schema.marks.clauseNumber!.spec.toDOM!(schema.marks.clauseNumber!.create(), true)).toEqual(["span", { style: NUMBER_STYLE }, 0]);
  });

  it("takes no other margin from pasted text", () => {
    for (const style of [null, "", "margin-left: 35.4pt; text-indent: -18pt", "margin-left:400pt", "break-before: auto"]) {
      expect(readKeptStyle(style)).toEqual({ newPage: false, indentPt: 0, hanging: false });
    }
  });
});
