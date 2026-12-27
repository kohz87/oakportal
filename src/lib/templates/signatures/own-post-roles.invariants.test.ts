import fc from "fast-check";
import { expect, it } from "vitest";
import { openPoints } from "@/lib/live-doc/open-points";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { clauseLine } from "@/lib/templates/clause-line";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { SIGNS_AS } from "./signs-as";

const DIRECTOR = SIGNS_AS.directors!;
const block = (role: string): TiptapNode => ({ type: "oakSignature", attrs: { role, fields: ["signature", "name"] } });
const posts = fc.array(fc.constantFrom("Director", "Nominee director", "Managing director", ""), { minLength: 1, maxLength: 4 });
const words = (html: string) => html.replace(/<[^>]+>/g, "\n").split("\n").map((one) => one.trim()).filter(Boolean);

// Regression: the block printed for each director said "Director" for a nominee director, and for somebody from the contacts who holds no post.
it("a signature block for each director prints the post each of them holds, and none for somebody without one, also from a standard clause", () => {
  fc.assert(
    fc.property(posts, fc.boolean(), fc.boolean(), (roles, linked, hides) => {
      const data = { "repeat.directors": roles.map((role, at) => ({ key: "officer:" + at, values: { "director.name": "ZZ " + at, "director.role": role } })) };
      const partials = new Map([["shared", { type: "doc", content: [block(DIRECTOR)] } as TiptapNode]]);
      const doc: TiptapNode = { type: "doc", ...(hides ? { attrs: { emptyDetails: "nothing" } } : {}), content: [{ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "required"), repeat: "directors" }, content: [linked ? clauseLine("shared") : block(DIRECTOR)] }] };
      const live = makeLiveExample(doc, data, { partials });
      for (const html of [renderTemplateBody(doc, data, partials, "preview"), renderLiveHtml(live)]) {
        expect(words(html).filter((word) => /director$/i.test(word))).toEqual(roles.filter(Boolean));
        expect(html).not.toMatch(/<p[^>]*><\/p>/);
      }
      // Where empty details print nothing a missing post keeps nothing from going; elsewhere the document asks for it.
      expect(openPoints(live).blanks > 0).toBe(!hides && roles.includes(""));
    }),
  );
});

it("what somebody wrote there themselves stays as written", () => {
  const doc: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "required"), repeat: "directors" }, content: [block("Chairman")] }] };
  expect(renderTemplateBody(doc, { "repeat.directors": [{ key: "officer:a", values: { "director.name": "ZZ A", "director.role": "Nominee director" } }] }, new Map(), "preview")).toContain("Chairman");
});
