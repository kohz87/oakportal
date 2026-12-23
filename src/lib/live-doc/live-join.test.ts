import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { applyLiveRules } from "./apply-live-rules";
import { checkLiveJson } from "./check-live-json";
import { dropOtherYearFees } from "./drop-other-year-fees";
import { liveChangeSummary } from "./live-change-summary";
import type { LiveDocument } from "./live-document";
import { liveFieldSpecs } from "./live-field-specs";
import { livePlaceholderData } from "./live-placeholder-data";
import { liveQuestions } from "./live-questions";
import { liveYearEnd } from "./live-year-end";
import { maskTypedIds } from "./mask-typed-ids";
import { renderLiveHtml } from "./render-live-html";
import { setField } from "./set-field";
import { toggleSection } from "./toggle-section";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const spec = (key: string, type: FieldSpec["type"], more: Partial<FieldSpec> = {}): FieldSpec => ({ key, label: key, type, choices: [], source: "set", ...more });
const put = (live: LiveDocument, key: string, value: string, person: { list: string; key: string } | null = null): LiveDocument => ({
  doc: live.doc,
  state: setField(live.state, { key, person }, { value, source: "person", sourceNote: null, idKey: null, at: "2026-12-23T05:00:00.000Z", byId: "zz" }),
});

describe("ID numbers a person typed", () => {
  const template = doc(line("{{nominee.name}}, {{nominee.idNumber}}"), line("{{#each officers as officer}}"), line("{{officer.idNumber}}"), line("{{/each}}"));
  const made = makeLiveExample(template, { "nominee.name": "ZZ", "nominee.idNumber": "", officers: [{ name: "ZZ Tan", idNumber: "S••••567D" }] }, { specs: [spec("nominee.name", "person"), spec("nominee.idNumber", "text")], peopleIdKeys: { officers: ["officer:zz1"] } });
  const officer = { list: "officers", key: "p1" };
  const ids = () => {
    let next = 0;
    return () => "zz" + ++next;
  };

  it("are stored masked, whatever they are, and print in full from the numbers kept beside the document", () => {
    const number = fc.stringMatching(/^[A-Z0-9]{5,14}$/);
    fc.assert(fc.property(number, number, (one, two) => {
      const { live, typedIds } = maskTypedIds(put(put(made, "nominee.idNumber", one), "idNumber", two, officer), {}, ids());
      const stored = JSON.stringify(live);
      expect(stored).not.toContain('"' + one + '"');
      expect(stored).not.toContain('"' + two + '"');
      checkLiveJson({ contentJson: live.doc, liveState: live.state }, made);
      const html = renderLiveHtml(live, new Map(Object.entries(typedIds)));
      expect(html).toContain("<p>ZZ, " + one + "</p>");
      expect(html).toContain("<p>" + two + "</p>");
      expect(renderLiveHtml(live)).toContain("••••");
    }));
  });

  it("keep their key when saved again; another number that reads the same masked is another one, and counts as a change", () => {
    const first = maskTypedIds(put(made, "nominee.idNumber", "S1234567D"), {}, () => "a");
    expect(maskTypedIds(put(made, "nominee.idNumber", "S1234567D"), first.typedIds, () => "b")).toEqual(first);
    const second = maskTypedIds(put(first.live, "nominee.idNumber", "S9994567D"), first.typedIds, () => "b");
    expect(second.live.state.fields["nominee.idNumber"]).toMatchObject({ value: "S••••567D", idKey: "typed:b" });
    expect(second.typedIds).toEqual({ "typed:a": "S1234567D", "typed:b": "S9994567D" });
    expect(liveChangeSummary(first.live, second.live).fields).toEqual(["nominee.idNumber"]);
  });

  it("a state that names a typed number and shows it open is refused", () => {
    const { live } = maskTypedIds(put(made, "nominee.idNumber", "S1234567D"), {}, () => "a");
    const open = { ...live.state, fields: { ...live.state.fields, "nominee.idNumber": { ...live.state.fields["nominee.idNumber"]!, value: "S1234567D" } } };
    expect(() => checkLiveJson({ contentJson: live.doc, liveState: open })).toThrow("must be stored masked");
  });
});

describe("the names of a repeat's items", () => {
  const asked = (live: LiveDocument) => liveQuestions(live).questions.map((one) => one.key);
  it("outside their repeat are a question, also once somebody answered it", () => {
    const live = makeLiveExample(doc(line("{{#each officers as officer}}"), line("{{officer.name}}"), line("{{/each}}"), line("Signed by {{officer.name}}")), { officers: [{ name: "ZZ Tan" }] });
    expect(asked(live)).toEqual(["officer.name"]);
    const answered = put(live, "officer.name", "ZZ Lim");
    expect(asked(answered)).toEqual(["officer.name"]);
    expect(renderLiveHtml(answered)).toBe("<p>ZZ Tan</p>\n<p>Signed by ZZ Lim</p>");
  });
  it("in a repeated section are none; the same name outside it still is", () => {
    const repeated = section("each", { repeat: "directors" }, line("{{director.name}}, {{item.shares}}, {{venue}}"));
    const data = { "repeat.directors": [{ key: "officer:a", values: { "director.name": "ZZ Tan", "item.shares": "10" } }] };
    expect(asked(makeLiveExample(doc(repeated), data))).toEqual(["venue"]);
    expect(liveQuestions(makeLiveExample(doc(repeated, section("b", {}, line("{{director.name}}"))), data)).questions.map((one) => [one.key, one.places])).toEqual([["venue", 1], ["director.name", 1]]);
  });
});

describe("the question that holds the financial year", () => {
  const template = doc(section("a", { use: "required" }, line("Closing {{closing}}, fees {{company.directorsFees}}")), section("b", { use: "off" }, line("{{period}}")));
  const data = { closing: "31 Dec 2025", period: "", company: { directorsFees: "S$1,000.00" } };
  const specs = [spec("closing", "date", { documentYear: true }), spec("period", "date")];
  const live = makeLiveExample(template, data, { specs });
  const fees = (one: LiveDocument) => one.state.fields["company.directorsFees"]!.value;

  it("stays named in the document, and no browser can change which one it is", () => {
    expect(liveYearEnd(live)).toBe("2025-12-31");
    expect(liveYearEnd(put(live, "closing", "soon"))).toBeNull();
    const sent = JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state }).replace(',"documentYear":true', ""));
    expect(() => checkLiveJson(sent, live)).toThrow("Reload the page");
  });

  it("another year blanks the fees read for the saved one, going back returns them, and typed fees stay", () => {
    const other = dropOtherYearFees(live, put(live, "closing", "31 Dec 2024"));
    expect(fees(other)).toBe("");
    expect(fees(dropOtherYearFees(live, put(other, "closing", "31 Dec 2025")))).toBe("S$1,000.00");
    expect(fees(dropOtherYearFees(live, put(put(live, "company.directorsFees", "S$5"), "closing", "31 Dec 2024")))).toBe("S$5");
    expect(dropOtherYearFees(live, live)).toBe(live);
  });

  it("a question only an off section asks does not count until the section is on; one written over in the text still does", () => {
    const unnamed = makeLiveExample(template, data, { specs: [spec("closing", "text"), spec("period", "date")] });
    expect(liveYearEnd(unnamed)).toBeUndefined();
    expect(liveYearEnd(toggleSection(unnamed, "b", true, "person"))).toBeNull();
    const gone = { ...live, doc: { ...live.doc, content: [{ ...live.doc.content![0]!, content: [line("Closing, fees")] }] } };
    expect(liveYearEnd(gone)).toBe("2025-12-31");
    expect(applyLiveRules(gone).live).toEqual(gone);
  });
});

describe("what a live document shares with the older way", () => {
  it("a choice keeps the words people read beside the value it prints", () => {
    const choices = [{ value: "a", label: "First" }, { value: "Second", label: "Second" }];
    const live = makeLiveExample(doc(line("{{holder}}")), { holder: "a" }, { specs: [spec("holder", "choice", { choices })] });
    expect(live.state.fields.holder!.options).toEqual([{ value: "a", label: "First" }, "Second"]);
    checkLiveJson({ contentJson: live.doc, liveState: live.state });
    expect(liveFieldSpecs(live.state)[0]!.choices).toEqual(choices);
    expect(renderLiveHtml(live)).toBe("<p>a</p>");
  });

  it("a value of several lines prints on several lines, as the template prints it", () => {
    const template = doc(line("To {{company.address.letter}}."));
    const data = { company: { address: { letter: "1 ZZ Road\nSingapore <1>" } } };
    const live = makeLiveExample(template, data);
    expect(renderLiveHtml(live)).toBe("<p>To 1 ZZ Road<br>Singapore &lt;1&gt;.</p>");
    expect(renderLiveHtml(live)).toBe(renderTemplateBody(template, data, new Map(), "preview"));
    // A box of one line would lose the line ends.
    expect(live.state.fields["company.address.letter"]!.type).toBe("textarea");
  });

  it("the values automations read follow the document's answers; what came from the records stays", () => {
    const live = put(makeLiveExample(doc(line("{{fee}} {{gone}} {{company.name}}")), { fee: "1", company: { name: "ZZ" } }), "fee", "2");
    expect(livePlaceholderData({ fee: "1", other: "x", company: { name: "ZZ" } }, live.state)).toEqual({ fee: "2", other: "x", company: { name: "ZZ" } });
    expect(livePlaceholderData({ fee: "1" }, put(live, "fee", "").state)).toEqual({ fee: "" });
  });
});
