import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { wholeBlocks } from "../../../../tests/helpers/template-doc-arbitraries";
import { listSignatureNodes } from "@/lib/live-doc/list-signature-nodes";
import { clauseLine } from "@/lib/templates/clause-line";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { SIGNATURE_FIELDS } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { partialInputSchema } from "@/server/templates/schemas";

const DATA = { company: { name: "ZZ UX TEST Kopi" }, meeting: { date: "1 Jan" }, officers: [{ name: "ZZ One" }, { name: "ZZ Two" }], directors: [{ name: "ZZ One" }, { name: "ZZ Two" }] };
const CLAUSE: [string, TiptapNode] = ["clause", { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Clause for {{nominee}}" }] }] }];
const signature: fc.Arbitrary<TiptapNode> = fc
  .record({ role: fc.constantFrom("Director", "{{director.name}}", "{{officer.name}}", "{{company.name}}"), fields: fc.uniqueArray(fc.constantFrom(...SIGNATURE_FIELDS), { minLength: 1 }) })
  .map((attrs) => ({ type: "oakSignature", attrs }));

describe("a signature block in a section of the library", () => {
  it("prints, and is signed in the document, exactly as if it stood in the template", () => {
    const parts = fc.record({ before: wholeBlocks, sign: fc.array(signature, { minLength: 1, maxLength: 3 }), after: wholeBlocks, repeat: fc.constantFrom(null, "directors" as const), numbered: fc.boolean() });
    fc.assert(
      fc.property(parts, ({ before, sign, after, repeat, numbered }) => {
        const wording = [...before, ...sign, ...after];
        expect(partialInputSchema.safeParse({ name: "shared", category: "OTHER", contentJson: { type: "doc", content: wording } }).error?.issues ?? []).toEqual([]);
        const template = (content: TiptapNode[]): TiptapNode => ({ type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("s1", "ZZ", "required"), repeat, numbered }, content }] });
        const partials = new Map([CLAUSE, ["shared", { type: "doc", content: wording }] as const]);
        const [linked, own] = [template([clauseLine("shared")]), template(wording)];
        expect(renderTemplateBody(linked, DATA, partials, "preview")).toBe(renderTemplateBody(own, DATA, partials, "preview"));
        const live = makeLiveExample(linked, DATA, { partials });
        expect(live).toEqual(makeLiveExample(own, DATA, { partials }));
        // A section repeated for nobody holds nothing to sign.
        if (repeat === null) expect(listSignatureNodes(live.doc).length).toBeGreaterThanOrEqual(sign.length);
      }),
      { numRuns: 200 },
    );
  });
});
