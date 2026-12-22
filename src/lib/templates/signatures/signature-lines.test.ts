import { Editor } from "@tiptap/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { SIGNATURE_FIELDS } from "@/lib/templates/sections/oak-node-schemas";

type Drawn = [string, object, ...unknown[]];
const decode = (html: string) => html.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

describe("a signature block", () => {
  it("has the same lines in the template editor as on paper, whatever its settings", () => {
    const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content: [{ type: "paragraph" }] } });
    const type = editor.schema.nodes.oakSignature!;
    fc.assert(fc.property(fc.subarray([...SIGNATURE_FIELDS], { minLength: 1 }), fc.constantFrom("", "Director", "Chair of <ZZ> & Co"), (fields, role) => {
      const node = { type: "oakSignature", attrs: { role, fields } };
      const [, , ...drawn] = type.spec.toDOM!(type.create(node.attrs)) as unknown as Drawn;
      const paper = renderTemplateBody({ type: "doc", content: [node] }, {}, new Map(), "preview");
      const printed = [...paper.matchAll(/<p>(.*?)<\/p>/gs)].map((match) => decode(match[1]!));
      expect(drawn.map((line) => (line as unknown[])[2])).toEqual(printed);
      expect(printed).toHaveLength(fields.length + (role ? 1 : 0));
    }), { numRuns: 60 });
  });
});
