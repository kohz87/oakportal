import fc from "fast-check";
import { expect, it } from "vitest";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { beforeGenerateText } from "./before-generate-text";
import { documentOpen } from "./document-open";
import { documentToDo } from "./document-to-do";
import { nextWithBlanks } from "./next-with-blanks";
import type { OpenedCompany } from "./setup-types";

const line = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", content });
const words = (text: string): TiptapNode => ({ type: "text", text });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });

// What one document has open: an orange field, a reference to a section that is off, a headline with nothing under it, a list with nobody in it, something the server says.
const gaps = fc.record({ blank: fc.boolean(), ref: fc.boolean(), headline: fc.boolean(), nobody: fc.boolean(), told: fc.boolean() });
type Gaps = typeof gaps extends fc.Arbitrary<infer T> ? T : never;
const make = (templateId: string, { blank, ref, headline, nobody, told }: Gaps) => {
  const live = makeLiveExample(
    {
      type: "doc",
      content: [
        section("top", { use: "required" }, line(words("ZZ "), words("{{bank}}"))),
        section("away", { numbered: true }, line(words("Off."))),
        ...(ref ? [section("ref", {}, line(words("See "), { type: "oakRef", attrs: { sectionId: "away" } }))] : []),
        ...(nobody ? [section("each", { repeat: "directors" }, line(words("I, {{director.name}}")))] : []),
        ...(headline ? [section("head", {}, line(words("RESOLVED THAT:"))), section("one", { numbered: true }, line(words("One.")))] : [section("one", { numbered: true }, line(words("One."))) ]),
      ],
    },
    { bank: blank ? "" : "ZZ Bank", "repeat.directors": [] },
    { ticks: { away: false, ...(headline ? { one: false } : {}) } },
  );
  return { document: { templateId, specs: [], live, made: live, word: false, asks: [], lost: false, aside: [] }, problems: told ? [{ templateId, message: "ZZ stops " + templateId + "." }] : [] };
};

it("the tab, the pill, the next document and the bar say the same of every document: complete for one is complete for all", () => {
  fc.assert(
    fc.property(fc.array(gaps, { minLength: 1, maxLength: 3 }), (all) => {
      const made = all.map((one, i) => make("t" + i, one));
      const company = { specs: [], problems: made.flatMap(({ problems }) => problems), documents: made.map(({ document }) => document) } as unknown as OpenedCompany;
      const state = { own: {}, masterValues: {}, companyIds: ["c"], templateIds: made.map(({ document }) => document.templateId) };
      const each = state.templateIds.map((templateId) => ({ companyId: "c", templateId }));
      const open = each.map((at) => documentOpen(state, company, at)!);
      each.forEach((at, i) => {
        const isOpen = Object.values(all[i]!).some(Boolean);
        expect((documentToDo(state, company, at) ?? 0) > 0).toBe(isOpen);
        const others = all.some((one, other) => other !== i && Object.values(one).some(Boolean));
        expect(nextWithBlanks(state, { c: company }, at) !== null).toBe(others);
      });
      const text = beforeGenerateText({ documents: each.length, open, unopened: 0 });
      expect(text.includes("complete")).toBe(all.every((one) => !Object.values(one).some(Boolean)));
      // One count of all that is open: only blanks are filled in, the rest is settled.
      const count = open.reduce((sum, one) => sum + one.blanks + one.deadRefs + one.needs.length, 0);
      const isSettled = all.some(({ ref, headline, nobody, told }) => ref || headline || nobody || told);
      if (count > 0) expect(text).toBe(count + (isSettled ? " to settle" : " to fill in"));
    }),
  );
});
