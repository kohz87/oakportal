import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import { leftBlankKeys } from "@/lib/live-doc/left-blank-keys";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { setField } from "@/lib/live-doc/set-field";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { emptyPersonFields } from "@/server/generation/repeats/empty-person-fields";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { mayBeEmpty } from "./may-be-empty";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const listDoc = (hides: boolean, repeat: SectionAttrs["repeat"], content: TiptapNode[]): TiptapNode => ({
  type: "doc", ...(hides ? { attrs: { emptyDetails: "nothing" } } : {}),
  content: [{ type: "oakSection", attrs: { ...newSectionAttrs("s1", "ZZ people", "on"), repeat }, content }, line("Dated {{custom.signed}}.")],
});
const doc = (hides: boolean, ...lines: string[]) => listDoc(hides, "directors", lines.map(line));
const DATA = { "repeat.directors": [{ key: "1", values: { "director.name": "ZZ Ang", "director.address": "" } }, { key: "2", values: { "director.name": "", "director.address": "1 ZZ Lane" } }] };
const LINES = ["{{director.name}} of {{director.address}}.", "{{director.address}}"];
const ON = [{ id: "s1", on: true }];
const bodyOf = (html: string) => html.slice(html.indexOf("<main>") + 6, html.indexOf("</main>")).replace(/<span class="tpl-missing"[^>]*>(.*?)<\/span>/g, "[$1]").replace(/<(?!br|\/?p\b)[^>]*>/g, "").replace(/\n/g, "");

describe("a detail a listed person does not have", () => {
  it("prints nothing in a template made from a Word file, where the name and the document's own fields are still asked for", () => {
    const template = doc(true, ...LINES);
    const live = makeLiveExample(template, DATA);
    for (const html of [renderTemplateHtml({ contentJson: template, data: DATA, partials: [] }), "<main>" + renderLiveHtml(live) + "</main>"]) {
      expect(bodyOf(html)).toMatch(/^<p>ZZ Ang of \.<\/p><p><br><\/p><p>\[[^\]]+\] of 1 ZZ Lane\.<\/p><p>1 ZZ Lane<\/p><p>Dated \[[^\]]+\]\.<\/p>$/);
    }
    // What keeps it from being finalised.
    expect(findBlanks(live).map(({ key, person }) => [key, person?.key ?? null])).toEqual([["name", "2"], ["custom.signed", null]]);
    expect(emptyPersonFields(template, ON, DATA, new Map())).toEqual({ missing: ["director.name"], blank: ["director.address"] });
  });

  it("is marked, and has to be filled, in every other template", () => {
    const template = doc(false, ...LINES);
    const live = makeLiveExample(template, DATA);
    for (const html of [renderTemplateHtml({ contentJson: template, data: DATA, partials: [] }), "<main>" + renderLiveHtml(live) + "</main>"]) {
      expect(bodyOf(html)).toMatch(/^<p>ZZ Ang of \[[^\]]+\]\.<\/p><p>\[[^\]]+\]<\/p>/);
    }
    expect(findBlanks(live)).toHaveLength(4);
    expect(leftBlankKeys(live)).toEqual([]);
    expect(emptyPersonFields(template, ON, DATA, new Map())).toEqual({ missing: ["director.address", "director.name"], blank: [] });
  });

  it("is never the name, nor all of a resolution, nor a field Oakportal has not", () => {
    const other = (text: string) => () => text;
    const may = (key: string) => mayBeEmpty(key, other(""));
    expect(["director.name", "item.name", "today", "company.address", "custom.note", "director.adress", "shareholder.something", "director.shareClass"].filter(may)).toEqual([]);
    expect(["director.address", "shareholder.identificationNumber", "signer.phone", "item.shares"].every(may)).toBe(true);
    expect(["resolution.heading", "resolution.wording"].map((key) => [mayBeEmpty(key, other("ZZ")), mayBeEmpty(key, other(" "))])).toEqual([[true, false], [true, false]]);
  });

  // Fault 3 of the review of round 4.
  it.each([["directors", "director.adress"], ["shareholders", "shareholder.something"]] as const)("is marked in a list of %s when Oakportal has no such field", (repeat, key) => {
    const head = key.split(".")[0]!;
    const template = listDoc(true, repeat, [line("{{" + head + ".name}} {{" + key + "}}")]);
    const data = { ["repeat." + repeat]: [{ key: "1", values: { [head + ".name"]: "ZZ Ang" } }], "custom.signed": "x", custom: { signed: "x" } };
    const live = makeLiveExample(template, data);
    expect(renderTemplateHtml({ contentJson: template, data, partials: [] })).toContain('<span class="tpl-missing">{{' + key + "}}");
    expect(renderLiveHtml(live)).toContain("tpl-missing");
    expect([blankKeys(live), leftBlankKeys(live)]).toEqual([[key], []]);
    expect(emptyPersonFields(template, ON, data, new Map())).toEqual({ missing: [key], blank: [] });
  });
});

describe("the details told as left blank", () => {
  // Fault 1 of the review of round 4.
  it("are every empty one in every list, absent from the record or empty in it, and never one that has to be filled as well", () => {
    const lists = ["directors", "shareholders", "contacts", "officers", "signers", "authorisedRepresentatives"] as const;
    fc.assert(fc.property(fc.constantFrom(...lists), fc.array(fc.constantFrom("filled", "empty", "absent"), { minLength: 11, maxLength: 11 }), (repeat, states) => {
      const fields = PERSON_FIELDS[repeat].map(({ key }, index) => ({ key, state: key.endsWith(".name") ? "filled" : states[index]! }));
      const template = listDoc(true, repeat, fields.map(({ key }) => line("ZZ {{" + key + "}}")));
      const data = { [repeatListTag({ ...newSectionAttrs("s1", "ZZ people", "on"), repeat })!]: [{ key: "1", values: Object.fromEntries(fields.flatMap(({ key, state }) => (state === "absent" ? [] : [[key, state === "filled" ? "ZZ" : ""]]))) }] };
      const empty = fields.filter(({ key, state }) => state !== "filled" && !key.endsWith(".isCorporate")).map(({ key }) => key);
      const live = makeLiveExample(template, data);
      expect(leftBlankKeys(live)).toEqual(empty);
      expect(blankKeys(live)).toEqual(["custom.signed"]);
      expect(emptyPersonFields(template, ON, data, new Map())).toEqual({ missing: [], blank: empty });
    }), { numRuns: 60 });
  });

  it("follow what is empty now", () => {
    const live = makeLiveExample(doc(true, "{{director.name}} {{director.address}}"), DATA);
    const put = (value: string) => ({ ...live, state: setField(live.state, { key: "address", person: { list: "repeat.directors", key: "1" } }, { value, source: "person", sourceNote: null, idKey: null, at: "2026-12-23T01:02:03.000Z", byId: null }) });
    expect([leftBlankKeys(live), leftBlankKeys(put("2 ZZ Road")), leftBlankKeys(put(" "))]).toEqual([["director.address"], [], ["director.address"]]);
  });
});

describe("a line of which nothing is left", () => {
  const text = (words: string, ...marks: string[]) => ({ type: "text", text: words, marks: marks.map((type) => ({ type })) });
  const print = (...content: TiptapNode[]) => bodyOf(renderTemplateHtml({ contentJson: listDoc(true, "directors", [{ type: "paragraph", content }]), data: { "repeat.directors": [{ key: "1", values: { "director.name": "ZZ" } }] }, partials: [] })).split("</p>")[0];

  // Fault 5 of the review of round 4.
  it("keeps underlined spaces: they are a line to sign on", () => {
    for (const spaces of ["     ", "\u00a0\u00a0", " "]) for (const marks of [["underline"], ["bold", "underline"], ["underline", "italic"]]) expect(print(text(spaces, ...marks)), JSON.stringify([spaces, marks])).toBe("<p>" + spaces);
  });

  it("is empty when only plain spaces or an underlined detail nobody has stand in it", () => {
    expect(print(text("   "))).toBe("<p><br>");
    expect(print(text("   ", "bold"))).toBe("<p><br>");
    expect(print(text("{{director.address}}", "underline"))).toBe("<p><br>");
  });
});
