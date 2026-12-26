import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { cutAtSignatures } from "@/lib/templates/sections/cut-at-signatures";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { checkLiveJson } from "../check-live-json";
import { findLiveChangeProblem } from "../find-live-change-problem";
import type { LiveDocument } from "../live-document";
import { renderLiveHtml } from "../render-live-html";
import { addLiveSections } from "./add-live-sections";
import { baseSectionIds } from "./base-section-ids";
import { joinSentSections } from "./join-sent-sections";
import { moveLiveSection } from "./move-live-section";
import { orderWithAdded } from "./order-with-added";
import { removeLiveSections } from "./remove-live-sections";

const line = (text: string): TiptapNode => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });
const block: TiptapNode = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } };
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const people = { "repeat.directors": [{ key: "officer:a", idKey: null, fromContacts: false, values: { "director.name": "ZZ Tan" } }, { key: "officer:b", idKey: null, fromContacts: false, values: { "director.name": "ZZ Lim" } }] };

const KINDS = ["plain", "numbered", "off", "signed", "typed", "each", "own", "loose"] as const;
type Kind = (typeof KINDS)[number];
const isSigned = (kind: Kind | undefined) => kind === "signed" || kind === "typed" || kind === "each" || kind === "own" || kind === "loose";
const isNumbered = (kind: Kind) => kind === "numbered" || kind === "off" || kind === "own";
const part = (kind: Kind, id: string): TiptapNode =>
  kind === "each" ? section(id, { repeat: "directors" }, line("I, {{director.name}}"), block)
  : kind === "loose" ? block
  : section(id, { numbered: isNumbered(kind), use: kind === "off" ? "off" : "on" }, line("Words " + id), ...(kind === "signed" || kind === "own" ? [block] : kind === "typed" ? [line("______________________  ZZ Tan")] : []));
const lists = fc.array(fc.constantFrom(...KINDS), { minLength: 1, maxLength: 7 }).filter((kinds) => kinds.some((kind) => kind !== "loose") && !kinds.some((kind, i) => kind === "loose" && kinds[i - 1] === "loose"));
const make = (kinds: readonly Kind[], under?: string) => makeLiveExample({ type: "doc", content: kinds.map((kind, i) => part(kind, "s" + i)) }, kinds.includes("each") ? people : {}, { resolutionsUnder: under });
const piece = makeLiveExample({ type: "doc", content: [section("here-new", { numbered: true }, line("RESOLVED new."))] }, {});
const add = (live: LiveDocument, index: number) => addLiveSections(live, piece, orderWithAdded(live, ["here-new"], index, true));

describe("the place of an added numbered section", () => {
  // Counterexample found by the review: a template without a place for resolutions got them below its signatures.
  it("is never under a signature block that stood above no numbered section, wherever it was asked for", () => {
    fc.assert(fc.property(lists, fc.nat(8), fc.option(fc.nat(6), { nil: undefined }), (kinds, index, under) => {
      const live = make(kinds, under === undefined ? undefined : "s" + under);
      const order = baseSectionIds(add(live, index).state);
      const place = order.indexOf("here-new");
      expect(order.toSpliced(place, 1)).toEqual(baseSectionIds(live.state));
      for (let at = 0; at < place; at += 1) if (isSigned(kinds[at])) expect(kinds.slice(at + 1).some(isNumbered)).toBe(true);
    }), { numRuns: 1000 });
  });

  it("at the end of the list is after the last numbered one, else under the headline of the template's place, else before the first signature block", () => {
    fc.assert(fc.property(lists.filter((kinds) => !kinds.includes("own")), fc.option(fc.nat(6), { nil: undefined }), (kinds, asked) => {
      const under = asked === undefined || kinds[asked] === undefined || kinds[asked] === "loose" ? -1 : asked;
      const live = make(kinds, under < 0 ? undefined : "s" + under);
      const last = kinds.findLastIndex(isNumbered);
      const signed = kinds.findIndex(isSigned);
      const wanted = last >= 0 ? last + 1 : under >= 0 && (signed < 0 || under < signed) ? under + 1 : signed >= 0 ? signed : kinds.length;
      expect(orderWithAdded(live, ["here-new"], kinds.length, true).indexOf("here-new")).toBe(wanted);
    }), { numRuns: 1000 });
  });

  it("any other section, and one a person moves, stands where they put it", () => {
    fc.assert(fc.property(lists, fc.nat(8), (kinds, index) => {
      const live = make(kinds);
      expect(orderWithAdded(live, ["here-new"], index, false).indexOf("here-new")).toBe(Math.min(index, kinds.length));
      expect(baseSectionIds(moveLiveSection(add(live, 99), "here-new", kinds.length).state).at(-1)).toBe("here-new");
    }));
  });
});

describe("a text without any section, as the oldest templates", () => {
  const texts = [
    { name: "signature blocks", content: [line("ZZ Minutes"), line("Signed"), block, line("ZZ Tan"), block], before: ["ZZ Minutes"], after: ["Signed"] },
    { name: "heading and date over the lines", content: [line("ZZ Minutes"), line("Signed copies are kept by the secretary."), { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Signatures" }] }, line(""), line("Dated this 26 December 2026"), line("______________________")], before: ["ZZ Minutes", "Signed copies"], after: ["Signatures", "Dated"] },
    { name: "lines, right under its only heading", content: [{ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "ZZ Minutes" }] }, line("________________")], before: ["ZZ Minutes"] },
    { name: "a table of them", content: [line("ZZ Minutes"), { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [block] }] }] }, line("ZZ foot")], before: ["ZZ Minutes"] },
    { name: "typed lines", content: [line("ZZ Minutes, ref ____ of ____"), line("______________________  ZZ Tan"), line("Signature: ________")], before: ["ZZ Minutes"] },
  ];

  for (const { name, content, before, after: under = [] } of texts) it("gets it above its " + name + ", and every word stays", () => {
    const live = makeLiveExample({ type: "doc", content }, {});
    const after = add(live, 1);
    checkLiveJson({ contentJson: JSON.parse(JSON.stringify(after.doc)), liveState: JSON.parse(JSON.stringify(after.state)) });
    const at = listSections(after.doc).findIndex(({ attrs }) => attrs.id === "here-new");
    const above = JSON.stringify(after.doc.content!.slice(0, at));
    for (const words of before) expect(above).toContain(words);
    for (const words of under) expect(above).not.toContain(words);
    expect(above).not.toMatch(/oakSignature|_{8}/);
    expect(after.doc.content!.filter((_, i) => i !== at).flatMap((one) => one.content!)).toEqual(live.doc.content);
    expect(renderLiveHtml(removeLiveSections(after, ["here-new"])).replace(/\s+/g, "").replace(/data-sign="[^"]*"/g, "")).toContain("ZZMinutes");
    // The server takes it, and Undo of it, with the section it made itself.
    expect(findLiveChangeProblem(joinSentSections(live, after, [piece]), after)).toBeNull();
    expect(findLiveChangeProblem(joinSentSections(after, live, [piece]), live)).toBeNull();
    // A second one follows the first.
    expect(orderWithAdded(after, ["here-two"], 99, true).indexOf("here-two")).toBe(at + 1);
  });

  it("is still taken when somebody deleted or typed the signatures before it was saved", () => {
    const signed = makeLiveExample({ type: "doc", content: [line("ZZ Minutes"), line("________________")] }, {});
    const bare = makeLiveExample({ type: "doc", content: [line("ZZ Minutes")] }, {});
    for (const [stored, typed] of [[signed, bare], [bare, signed]] as const) {
      const after = add({ doc: typed.doc, state: stored.state }, 1);
      expect(findLiveChangeProblem(joinSentSections(stored, after, [piece]), after)).toBeNull();
    }
  });

  it("is cut above the line that introduces the signatures, and never inside a repeat", () => {
    const content = [line("ZZ one"), line("Signed"), line("{{#each directors as director}}"), line("______________________"), line("{{/each}}")];
    expect(cutAtSignatures(content)).toBe(1);
    expect(cutAtSignatures(content.toSpliced(1, 1))).toBe(1);
    expect(cutAtSignatures(content.toSpliced(1, 1, line("Signed copies are kept.")))).toBe(2);
  });

  it("without a signature gets it at the end", () => {
    const live = makeLiveExample({ type: "doc", content: [line("ZZ one"), line("ZZ two")] }, {});
    expect(orderWithAdded(live, ["here-new"], 1, true)).toEqual(["text-1", "here-new"]);
    expect(orderWithAdded(makeLiveExample({ type: "doc", content: [line("ZZ"), block] }, {}), ["here-new"], 1, false)).toEqual(["text-1", "here-new"]);
  });
});
