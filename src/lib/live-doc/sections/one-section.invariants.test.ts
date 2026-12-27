import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { writtenSection } from "@/lib/templates/library/written-section";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { makeResolutionCase, resolutionCases } from "../../../../tests/helpers/resolution-live-cases";
import { checkLiveJson } from "../check-live-json";
import type { LiveDocument } from "../live-document";
import { openPoints } from "../open-points";
import { textSectionAttrs } from "../text-section-attrs";
import { renderLiveHtml } from "../render-live-html";
import { addLiveSections } from "./add-live-sections";
import { baseSectionIds } from "./base-section-ids";
import { liveSectionPiece } from "./live-section-piece";
import { liveSectionRows } from "./live-section-rows";
import { noResolutionNeed } from "./no-resolution-need";
import { orderWithAdded } from "./order-with-added";
import { removeLiveSections } from "./remove-live-sections";
import { rowOfSection } from "./row-of-section";
import { switchLiveSection } from "./switch-live-section";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const listed = (key: string, name: string, tag: string) => ({ key, idKey: null, fromContacts: false, values: { [tag + ".name"]: name } });
const valid = (live: LiveDocument) => checkLiveJson(JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })));

describe("one row of the list of sections", () => {
  it("switches a resolution with all of its parts, off leaves nothing of it on the paper and on brings back what stood there", () => {
    fc.assert(fc.property(resolutionCases, fc.nat(10), (given, nth) => {
      const live = makeResolutionCase(given);
      const rows = liveSectionRows(live).filter(({ always }) => !always);
      const row = rows[nth % Math.max(1, rows.length)];
      if (!row) return;
      const off = switchLiveSection(live, row.id, false);
      expect(liveSectionRows(off).find(({ id }) => id === row.id)!.on).toBe(false);
      expect(off.doc.content!.filter((node) => rowOfSection(off.state, textSectionAttrs(off.doc), String(node.attrs!.id)) === row.id)).toEqual([]);
      valid(off);
      const on = switchLiveSection(off, row.id, true);
      expect(liveSectionRows(on).find(({ id }) => id === row.id)!.on).toBe(true);
      if (row.on) expect(renderLiveHtml(on)).toBe(renderLiveHtml(live));
      valid(on);
    }), { numRuns: 300 });
  });

  it("stays when it always prints, or is the last there is", () => {
    const live = makeLiveExample({ type: "doc", content: [section("a", { use: "required" }, line("ZZ")), section("b", {}, line("ZZ"))] }, {});
    expect(switchLiveSection(live, "a", false)).toBe(live);
    const alone = makeLiveExample({ type: "doc", content: [section("b", {}, line("ZZ"))] }, {});
    expect(switchLiveSection(alone, "b", false)).toBe(alone);
  });

  it("taken out and put back from its own piece reads as before, with its words, answers and people", () => {
    const data = { company: { name: "ZZ Kopi" }, bank: "ZZ Bank", "repeat.directors": [listed("officer:a", "ZZ Tan", "director"), listed("officer:b", "ZZ Lim", "director")] };
    fc.assert(fc.property(fc.shuffledSubarray(["plain", "each", "last"], { minLength: 2 }), fc.nat(2), fc.stringMatching(/^own[a-z]{4}$/), (ids, nth, said) => {
      const made = makeLiveExample({ type: "doc", content: ids.map((id) => (id === "each" ? section("here-each", { repeat: "directors" }, line("I, {{director.name}}")) : section("here-" + id, {}, line(id + " at {{bank}}")))) }, data);
      const live: LiveDocument = { ...made, doc: { ...made.doc, content: made.doc.content!.map((node, i) => (i === nth ? { ...node, content: [...node.content!, line(said)] } : node)) } };
      const id = "here-" + ids[nth % ids.length]!;
      const piece = JSON.parse(JSON.stringify(liveSectionPiece(live, id))) as LiveDocument;
      const without = removeLiveSections(live, [id]);
      expect(baseSectionIds(without.state)).not.toContain(id);
      const back = addLiveSections(without, piece, baseSectionIds(live.state));
      expect(baseSectionIds(back.state)).toEqual(baseSectionIds(live.state));
      // In a document that has no such list yet, it brings its people.
      if (id === "here-each") expect(renderLiveHtml(addLiveSections(makeLiveExample({ type: "doc", content: [section("a", {}, line("ZZ"))] }, {}), piece, ["a", id]))).toMatch(/I, ZZ Tan[\s\S]*I, ZZ Lim/);
      const besides = (one: LiveDocument) => renderLiveHtml(one).replaceAll("<p>" + said + "</p>", "").replace(/\n+/g, "\n");
      expect(besides(back)).toBe(besides(live));
      if (id !== "here-each") expect(renderLiveHtml(back)).toBe(renderLiveHtml(live));
      valid(back);
    }));
  });
});

describe("what the sections of a document still need", () => {
  // under: the template keeps a place for resolutions below this section (the id its documents remember).
  const doc = (use: SectionAttrs["use"], heading: boolean, on: readonly boolean[], says = "Resolved:", under?: string) => makeLiveExample({ type: "doc", content: [section("top", { use: "required" }, line("ZZ")), section("head", { use }, line(says)), ...on.map((one, i) => section("r" + i, { numbered: true, use: one ? "on" : "off" }, line("RESOLVED.")))] }, {}, { ticks: heading ? {} : { head: false }, resolutionsUnder: under });

  it("is said exactly when a headline for resolutions is on and none of them is, also one that always prints", () => {
    fc.assert(fc.property(fc.constantFrom<SectionAttrs["use"]>("required", "on"), fc.boolean(), fc.array(fc.boolean(), { maxLength: 4 }), fc.boolean(), fc.constantFrom("Resolved:", "IT WAS RESOLVED THAT", "RESOLVED THAT: -", "Dear Sir,", "Dear Directors, on resolutions"), (use, heading, on, known, says) => {
      const live = doc(use, heading, on, says, known ? "head" : undefined);
      // Without a place it is known by, only one that leads into resolutions the document has is a headline.
      const isHeadline = !says.startsWith("Dear") && (known || on.length > 0);
      const needs = isHeadline && (use === "required" || heading) && !on.includes(true);
      const first = on.length > 0 ? "Switch on a resolution" : "Add a resolution";
      expect(noResolutionNeed(live)).toBe(needs ? (use === "required" ? first + "." : first + ", or switch off “ZZ head”.") : null);
      expect(openPoints(live).needs.length).toBe(needs ? 1 : 0);
    }));
  });

  it("a new resolution goes after the last one there is, else under the headline of the place its template keeps; with neither to the end", () => {
    fc.assert(fc.property(fc.nat(3), fc.boolean(), fc.boolean(), (count, known, numbered) => {
      const made = doc("on", true, Array.from({ length: count }, () => true), "Resolved:", known ? "head" : undefined);
      const live = addLiveSections(made, makeLiveExample({ type: "doc", content: [section("end", {}, line("Signed."))] }, {}), [...baseSectionIds(made.state), "end"]);
      const rows = baseSectionIds(live.state).length;
      const order = orderWithAdded(live, ["here-new"], rows, numbered);
      expect(order.indexOf("here-new")).toBe(numbered && (known || count > 0) ? 2 + count : rows);
      // Where somebody asked for it, it goes there.
      expect(orderWithAdded(live, ["here-new"], 1, numbered).indexOf("here-new")).toBe(1);
    }));
  });

  it("names a numbered section somebody wrote with a name and no words", () => {
    const own = (wording: string) => makeLiveExample({ type: "doc", content: [section("top", { use: "required" }, line("ZZ")), writtenSection({ name: "ZZ Thanks", category: "RESOLUTION", wording, use: "on" }, "here-1")] }, {});
    expect(openPoints(own("")).needs).toEqual(["Resolution “ZZ Thanks” has no wording."]);
    expect(openPoints(own("that all be thanked.")).needs).toEqual([]);
  });
});
