import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { liveEditorJson } from "@/components/editor/live-editor-json";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { ALL_RESOLUTIONS, makeResolutionCase } from "../../../../../../tests/helpers/resolution-live-cases";
import { addedOrder } from "./added-order";
import { putInResolutions } from "./put-in-resolutions";
import { INITIAL_WIZARD_STATE, type WizardState } from "./wizard-types";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const at = { companyId: "one", templateId: "letter" };

describe("the place a template keeps for resolutions, when a section is added to a document", () => {
  // As the page holds it: the editor fills in what a stored text leaves out.
  const none = liveEditorJson(makeResolutionCase({ list: { subject: "", items: [] }, people: [0], solvent: "" }));
  const typedIn = (live: LiveDocument): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (String(node.attrs?.id).startsWith("slot") ? { ...node, content: [...node.content!, line("ZZ own words")] } : node)) } });
  const order = [...baseSectionIds(none.state), "here-1"];

  it("goes when a numbered one stands there instead, and stays for any other and once somebody wrote in it", () => {
    expect(order).toContain("slot");
    expect(addedOrder({ made: none, live: none }, order, true)).toEqual(order.filter((id) => id !== "slot"));
    expect(addedOrder({ made: none, live: none }, order, false)).toEqual(order);
    expect(addedOrder({ made: none, live: typedIn(none) }, order, true)).toEqual(order);
    const given = makeResolutionCase({ list: { subject: "", items: [ALL_RESOLUTIONS[0]!] }, people: [0], solvent: "" });
    expect(addedOrder({ made: given, live: given }, baseSectionIds(given.state), true)).toEqual(baseSectionIds(given.state));
  });
});

describe("resolutions given for a template that has no place for them", () => {
  const section = (id: string, numbered: boolean): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), numbered }, content: [line("Words of " + id)] });
  const letter = (kinds: readonly boolean[]) => makeLiveExample({ type: "doc", content: kinds.map((numbered, i) => section("s" + i, numbered)) }, {});
  const given = (text: string): WizardState => ({ ...INITIAL_WIZARD_STATE, companyIds: ["one"], templateIds: ["letter"], masterValues: { "resolution.items": text } });

  it("all become sections of that document in their order, after its last numbered one, with every word", () => {
    const items = fc.array(fc.record({ heading: fc.constantFrom("ZZ FIRST", "ZZ Second"), body: fc.constantFrom("RESOLVED so.", "RESOLVED one.\n\nAnd two.") }), { minLength: 1, maxLength: 5 });
    fc.assert(fc.property(items, fc.array(fc.boolean(), { minLength: 1, maxLength: 6 }), (all, kinds) => {
      const put = putInResolutions(given(all.map(({ heading, body }) => "## " + heading + "\n" + body).join("\n")), at, letter(kinds))!;
      expect(put.added.map((one) => ("own" in one ? [one.own.name, one.own.wording, one.own.use] : []))).toEqual(all.map(({ heading, body }) => [heading, body, "on"]));
      const ids = put.added.map(({ id }) => id);
      const own = kinds.map((_, i) => "s" + i);
      expect(put.order.filter((id) => !ids.includes(id))).toEqual(own);
      expect(put.order.slice(put.order.indexOf(ids[0]!), put.order.indexOf(ids[0]!) + ids.length)).toEqual(ids);
      const last = kinds.lastIndexOf(true);
      expect(put.order.indexOf(ids[0]!)).toBe(last < 0 ? own.length : last + 1);
    }));
  });

  it("are not put in when a word of them would be lost: a subject line, one without a heading, or none at all", () => {
    for (const text of ["ZZ Subject\n## FIRST\nRESOLVED.", "RESOLVED without a heading.", "", "## ZZ NO WORDS\n"]) expect(putInResolutions(given(text), at, letter([true]))).toBeNull();
  });
});
