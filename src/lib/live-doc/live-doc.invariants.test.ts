import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { wholeBlocks } from "../../../tests/helpers/template-doc-arbitraries";
import { applyLiveRules } from "./apply-live-rules";
import { checkLiveJson } from "./check-live-json";
import { fieldInputValue } from "./field-input-value";
import { findBlanks } from "./find-blanks";
import { liveChangeSummary } from "./live-change-summary";
import type { LiveDocument } from "./live-document";
import { liveFieldTexts } from "./live-field-texts";
import { liveQuestions } from "./live-questions";
import type { LiveState } from "./live-state-schema";
import { printFieldValue } from "./print-field-value";
import { renderLiveHtml } from "./render-live-html";
import { sameJson } from "./same-json";
import { setField } from "./set-field";
import { stampLiveChanges } from "./stamp-live-changes";
import { toggleSection } from "./toggle-section";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const DATA = {
  company: { name: "ZZ Kopi Lane Pte. Ltd.", uen: null },
  nominee: "No",
  "meeting.date": "1 Dec 2026",
  officers: [{ name: "ZZ Tan", idNumber: "S••••567D" }, { name: "ZZ Lim", idNumber: null }],
};
const partials = new Map([["clause", doc(line("Clause of {{company.name}}."), line("{{ nominee }}"))]]);
const change = (value: string) => ({ value, source: "person" as const, sourceNote: null, idKey: null, at: "2026-12-23T05:00:00.000Z", byId: "zz-other" });

// Templates with sections, and text beside them, or without any. Repeats start and end in one part.
const part = fc.record({ inside: fc.boolean(), use: fc.constantFrom("required" as const, "on" as const, "off" as const), numbered: fc.boolean(), pageBreakBefore: fc.boolean(), rule: fc.option(fc.constantFrom({ field: "nominee", op: "equals" as const, value: "Yes" }, { field: "gone", op: "truthy" as const }), { nil: null }), blocks: wholeBlocks });
const templates = fc.array(part, { minLength: 1, maxLength: 5 }).map((parts) => doc(...parts.flatMap(({ inside, blocks, ...attrs }, i) => (inside ? [section("s" + i, attrs, ...blocks)] : blocks))));
const made = templates.map((template) => ({ template, live: makeLiveExample(template, DATA, { partials, peopleIdKeys: { officers: ["officer:zz1", "officer:zz2"] } }) }));
// What the marker of a missing value says differs on purpose (its label), and an empty section holds one empty line that is not printed, and
// a field in bold text carries its own bold.
const plain = (html: string) => html.replace(/<\/strong><strong>|<\/u><\/em><em><u>/g, "").replace(/<span class="tpl-missing">[^<]*<\/span>/g, "[?]").split("\n").filter((one) => one !== "" && !/^<p[^>]*><br><\/p>$/.test(one)).join("\n");
const asStored = (live: LiveDocument) => JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })) as { contentJson: unknown; liveState: unknown };

describe("a live document made from a template", () => {
  it("prints what the template printed, and is valid as stored", () => {
    fc.assert(fc.property(made, ({ template, live }) => {
      // Where every section is off a document could not be made, so nothing is compared.
      if (!live.doc.content?.length) return;
      expect(plain(renderLiveHtml(live))).toBe(plain(renderTemplateBody(template, DATA, partials, "preview")));
      const stored = asStored(live);
      expect(checkLiveJson(stored, checkLiveJson(stored))).toEqual(live);
      expect(JSON.stringify(live.doc)).not.toMatch(/\{\{ ?(company|meeting|officer|nominee)/);
    }), { numRuns: 300 });
  });

  it("switching a section off and on again returns the same text, values and print, whatever else is off", () => {
    fc.assert(fc.property(made, fc.array(fc.nat(9), { maxLength: 4 }), fc.nat(9), ({ live }, before, pick) => {
      const order = live.state.sectionOrder;
      if (order.length === 0 || !live.doc.content?.length) return;
      const start = before.reduce((now, i) => toggleSection(now, order[i % order.length]!, false, "person"), live);
      const id = order[pick % order.length]!;
      const { on, by } = start.state.sections[id]!;
      if (by === "required") return;
      const there = toggleSection(start, id, !on, "person");
      checkLiveJson(asStored(there), live);
      const back = toggleSection(there, id, on, by);
      expect(back).toEqual(start);
      expect(renderLiveHtml(back)).toBe(renderLiveHtml(start));
    }), { numRuns: 300 });
  });

  it("changing a field changes nothing but the places of that field", () => {
    fc.assert(fc.property(made, fc.nat(9), fc.constantFrom("ZZ {{company.uen}} <b>", "", " ", "x."), ({ live }, pick, value) => {
      const key = live.state.fieldOrder[pick % Math.max(1, live.state.fieldOrder.length)];
      if (!key) return;
      const state = setField(live.state, { key, person: null }, change(value));
      const [before, after] = [liveFieldTexts(live.doc, live.state), liveFieldTexts(live.doc, state)];
      for (const [node, text] of before) if (node.attrs?.key !== key || node.attrs.person) expect(after.get(node)).toEqual(text);
      const others = (one: LiveState) => ({ ...one, fields: { ...one.fields, [key]: null } });
      expect(others(state)).toEqual(others(live.state));
      if (value.trim() === "") expect(state.fields[key]!.value).toBe("");
    }), { numRuns: 200 });
  });
});

describe("sections and their rules", () => {
  const RULED = doc(line("Before"), section("a", { use: "required" }, line("A")), section("b", { use: "off", rule: { field: "nominee", op: "equals", value: "Yes" } }, line("B {{fee}}")), line("Between"), section("c", { use: "on" }, line("C")));
  const live = makeLiveExample(RULED, DATA);
  const answer = (from: LiveDocument, value: string) => applyLiveRules({ ...from, state: setField(from.state, { key: "nominee", person: null }, change(value)) });

  it("a new answer moves the sections its rule decides, says which, and going back takes them back", () => {
    const yes = answer(live, "Yes");
    expect(yes.moved).toEqual([{ id: "b", title: "ZZ b", on: true }]);
    expect(renderLiveHtml(yes.live)).toBe('<p>Before</p>\n<p>A</p>\n<p>B <span class="tpl-missing">Fee</span></p>\n<p>Between</p>\n<p>C</p>');
    expect(answer(yes.live, "No").live.doc).toEqual(live.doc);
    expect(answer(yes.live, "").live.state.sections.b!.by).toBe("default");
  });

  it("never overturns a person's tick", () => {
    const ticked = toggleSection(toggleSection(live, "b", true, "person"), "c", false, "person");
    for (const value of ["Yes", "No", ""]) expect(answer(ticked, value).moved).toEqual([]);
  });

  it("a required section and the last one in the text stay", () => {
    expect(toggleSection(live, "a", false, "person")).toBe(live);
    const single = makeLiveExample(doc(section("x", {}, line("X"))), {});
    expect(toggleSection(single, "x", false, "person")).toBe(single);
  });

  it("asks only what the sections that are on need, and what decides one", () => {
    expect(liveQuestions(live).questions).toEqual([{ key: "nominee", places: 0, decides: true }]);
    expect(liveQuestions(answer(live, "Yes").live).questions.map((one) => one.key).sort()).toEqual(["fee", "nominee"]);
  });

  it("an edit is described by keys and counts, never by its words", () => {
    const next = toggleSection(answer(live, "ZZ secret").live, "c", false, "person");
    expect(liveChangeSummary(live, next)).toEqual({ added: 0, removed: 0, fields: ["nominee"], people: 0, on: [], off: ["c"], sectionsAdded: 0, sectionsRemoved: 0, moved: false, text: false, summary: "Changed 1 field, turned off 1 section" });
  });
});

describe("what a field prints", () => {
  const html = (text: string, data: Record<string, unknown>) => renderLiveHtml(makeLiveExample(doc(line(text)), data));

  it("a value with braces or HTML prints as typed", () => {
    expect(html("Of {{a}}.", { a: "{{company.name}} <b>&" })).toBe("<p>Of {{company.name}} &lt;b&gt;&amp;.</p>");
  });
  it("a value that ends in a full stop gives it up before the sentence's own, also when the field is bold", () => {
    expect(html("Of {{company.name}}.", DATA)).toBe("<p>Of ZZ Kopi Lane Pte. Ltd.</p>");
    const bold = makeLiveExample(doc({ type: "paragraph", content: [{ type: "text", text: "{{company.name}}", marks: [{ type: "bold" }] }, { type: "text", text: "." }] }), DATA);
    expect(renderLiveHtml(bold)).toBe("<p><strong>ZZ Kopi Lane Pte. Ltd</strong>.</p>");
  });
  it("an ID number prints in full, masked, or as a blank when its record is gone", () => {
    const live = makeLiveExample(doc(line("{{#each officers as officer}}"), line("{{officer.idNumber}}"), line("{{/each}}")), DATA, { peopleIdKeys: { officers: ["officer:zz1", "officer:zz2"] } });
    expect(renderLiveHtml(live)).toContain("<p>S••••567D</p>");
    expect(renderLiveHtml(live, new Map([["officer:zz1", "ZZ1234567"]]))).toContain("<p>ZZ1234567</p>");
    expect(renderLiveHtml(live, new Map([["officer:zz1", null]]))).not.toContain("••••");
    expect(findBlanks(live)).toEqual([{ key: "idNumber", person: { list: "officers", key: "p2" } }]);
  });
  it("a printed value goes back into its box and prints the same again", () => {
    const spec = (type: FieldSpec["type"]): FieldSpec => ({ key: "a", label: "A", type, choices: [], source: "stored" });
    for (const [type, typed] of [["date", "2026-12-01"], ["time", "14:30"], ["boolean", "yes"], ["boolean", "no"], ["currency", "1000"], ["fee", "S$2400"], ["number", "12"], ["text", "ZZ x"]] as const) {
      const printed = printFieldValue(spec(type), typed);
      expect(printFieldValue(spec(type), fieldInputValue(printed, type))).toBe(printed);
    }
  });
  it("an amount in its box has no S$ of its own: the box shows one", () => {
    expect(fieldInputValue("S$2,400.00", "currency")).toBe("2,400.00");
    expect(fieldInputValue("S$2,400.00", "fee")).toBe("2,400.00");
    expect(fieldInputValue("S$ is text here", "text")).toBe("S$ is text here");
  });
});

describe("what a browser may send", () => {
  const live = makeLiveExample(doc(section("a", { use: "required" }, line("A {{fee}}")), section("b", {}, line("B"))), { ...DATA, fee: "1" }, { peopleIdKeys: { officers: ["officer:zz1", null] } });
  const send = (edit: (sent: { contentJson: TiptapNode; liveState: LiveState }) => void) => {
    const sent = asStored(live) as { contentJson: TiptapNode; liveState: LiveState };
    edit(sent);
    return () => checkLiveJson(sent, live);
  };
  it("the stored document with other wording passes", () => {
    expect(send(({ contentJson }) => (contentJson.content![0]!.content = [line("Mine")]))).not.toThrow();
  });
  it.each<[string, (sent: { contentJson: TiptapNode; liveState: LiveState }) => void]>([
    ["a section missing from the text", ({ contentJson }) => contentJson.content!.pop()],
    ["text beside the sections", ({ contentJson }) => contentJson.content!.push(line("x"))],
    ["sections in another order", ({ contentJson }) => contentJson.content!.reverse()],
    ["a section made optional", ({ contentJson }) => ((contentJson.content![0]!.attrs as SectionAttrs).use = "on")],
    ["another rule", ({ contentJson }) => ((contentJson.content![1]!.attrs as SectionAttrs).numbered = true)],
    ["a field nobody knows", ({ contentJson }) => (contentJson.content![0]!.content = [{ type: "paragraph", content: [{ type: "oakField", attrs: { key: "nope", person: null } }] }])],
    ["a node the editor has not", ({ contentJson }) => contentJson.content![0]!.content!.push({ type: "script" })],
    ["another label", ({ liveState }) => (liveState.fields.fee!.label = "x")],
    ["a tick said to be the batch's", ({ liveState }) => (liveState.sections.b!.by = "batch")],
    ["another person's number", ({ liveState }) => (liveState.people.officers![1]!.idKey = "contact:zz9")],
    ["a person's value said to be from the record", ({ liveState }) => (liveState.people.officers![0]!.fields.name = { value: "x", source: "company" })],
  ])("refuses %s", (_what, edit) => {
    expect(send(edit)).toThrow(/Reload the page/);
  });
  it("who and when are written by the server, on changed values only", () => {
    const after = { ...live, state: setField(live.state, { key: "fee", person: null }, { ...change("2"), byId: "zz-forged" }) };
    const stamped = stampLiveChanges(live, after, { at: "2027-01-01T00:00:00.000Z", byId: "zz-real" });
    expect(stamped.state.fields.fee).toMatchObject({ value: "2", byId: "zz-real", at: "2027-01-01T00:00:00.000Z" });
    expect(sameJson(stampLiveChanges(live, live, { at: "2027-01-01T00:00:00.000Z", byId: "x" }), live)).toBe(true);
  });
});
