import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { wholeBlocks } from "../../../../tests/helpers/template-doc-arbitraries";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { renderTemplateBody } from "../render-template-body";
import type { TiptapNode } from "../tiptap-types";
import { decideSections } from "./decide-sections";
import { fieldsBySection } from "./fields-by-section";
import { fieldsInUse } from "./fields-in-use";
import { listSections } from "./list-sections";
import { newSectionAttrs } from "./new-section-attrs";
import type { SectionAttrs } from "./oak-node-schemas";
import { printedTemplateText } from "./printed-template-text";

const text = (value: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: value }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const section = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, id, "on"), ...attrs }, content });
const ticks = fc.record({ a: fc.boolean(), b: fc.boolean() });
const clauses = fc.record({ clause: wholeBlocks, nowhere: wholeBlocks }).map((all) => new Map(Object.entries(all).map(([name, blocks]) => [name, doc(...blocks)])));
// The blanks a printed copy marks, by the key it names.
const blanks = (html: string) => new Set([...html.matchAll(/<span class="tpl-missing">\{\{([\w.]+)\}\}<\/span>/g)].map((match) => match[1] ?? ""));

describe("the fields one document needs", () => {
  it("every blank that prints is counted, standard clauses included, whatever is ticked", () => {
    let seen = 0;
    fc.assert(fc.property(wholeBlocks, wholeBlocks, wholeBlocks, clauses, ticks, (loose, first, second, partials, person) => {
      const parts = doc(...loose, section("a", first), section("b", second));
      const decisions = decideSections(listSections(parts), { person, values: {} });
      const { printed } = fieldsInUse(fieldsBySection(parts, partials), decisions);
      for (const key of blanks(renderTemplateBody(parts, {}, partials, "preview", { person }))) {
        seen += 1;
        expect(printed).toContain(key);
      }
    }), { numRuns: 200 });
    expect(seen).toBeGreaterThan(20);
  });

  it("only what an off section uses is neither printed, nor asked, nor in the text searched for ID numbers", () => {
    fc.assert(fc.property(wholeBlocks, wholeBlocks, clauses, fc.boolean(), (first, second, partials, linked) => {
      const secret = linked ? [text("{{> secret}}")] : [text("{{nominee.idNumber}}")];
      const all = new Map([...partials, ["secret", doc(text("{{nominee.idNumber}}"))]]);
      const parts = doc(...first, section("b", [...second, ...secret], { use: "off" }));
      const template = { content: "<p>{{nominee.idNumber}}</p>", contentJson: parts };
      for (const on of [false, true]) {
        const decisions = decideSections(listSections(parts), { person: on ? { b: true } : {}, values: {} });
        const { printed, asked } = fieldsInUse(fieldsBySection(parts, all), decisions);
        expect([printed.includes("nominee.idNumber"), asked.includes("nominee.idNumber"), printedTemplateText(template, decisions, all).includes("nominee.idNumber")]).toEqual([on, on, on]);
      }
    }), { numRuns: 200 });
  });

  it("a question is a yes or no only when every rule that reads it takes a Yes or a No and nothing prints it", () => {
    const of = (...parts: TiptapNode[]) => fieldsBySection(doc(...parts)).find(({ key }) => key === "bank")?.yesNo;
    const ruled = (id: string, field: string, value: string, content = "ZZ") => section(id, [text(content)], { rule: { field, op: "equals", value } });
    expect(of(ruled("a", "bank", "Yes"), ruled("b", "bank", "No"))).toBe(true);
    expect(of(ruled("a", "bank", "Yes"), ruled("b", "bank", "DBS"))).toBeUndefined();
    expect(of(ruled("a", "bank", "Yes"), text("{{bank}}"))).toBeUndefined();
    expect(of(ruled("a", "bank", "Yes", "{{bank}}"))).toBeUndefined();
    expect(fieldsBySection(doc(ruled("a", "company.name", "Yes")))[0]!.yesNo).toBeUndefined();
  });

  it("a field in two sections is needed when either is on; a rule's field is asked only while the rule still decides", () => {
    const parts = doc(section("a", [text("{{fee}}")]), section("b", [text("{{fee}}")], { rule: { field: "nominee", op: "truthy" } }));
    const uses = fieldsBySection(parts);
    const of = (person: Record<string, boolean>) => fieldsInUse(uses, decideSections(listSections(parts), { person, values: {} }));
    expect(of({ a: false })).toEqual({ printed: ["fee"], asked: ["fee", "nominee"] });
    expect(of({ b: false })).toEqual({ printed: ["fee"], asked: ["fee"] });
    expect(of({ a: false, b: false })).toEqual({ printed: [], asked: [] });
  });

  it("a repeat's own name is a field outside its repeat and none inside it", () => {
    const repeat = [text("{{#each officers as officer}}"), text("{{officer.name}}"), text("{{/each}}")];
    const keys = (...content: TiptapNode[]) => fieldsBySection(doc(...content)).map((use) => use.key);
    expect(keys(...repeat)).toEqual([]);
    expect(keys(...repeat, text("{{officer.name}}"))).toEqual(["officer.name"]);
    expect(prepareTemplateWrite(doc(...repeat, text("{{officer.name}}"))).placeholders).toEqual([{ type: "field", key: "officer.name" }]);
    // Answered, it prints outside; inside, each officer keeps their own name.
    const html = renderTemplateBody(doc(...repeat, text("{{officer.name}}")), { officers: [{ name: "ZZ UX TEST Inside" }], officer: { name: "ZZ UX TEST Outside" } }, new Map(), "preview");
    expect([html.split("Inside").length, html.split("Outside").length]).toEqual([2, 2]);
  });

  it("asks for what a standard clause needs, and leaves a clause that includes itself out", () => {
    const partials = new Map([["one", doc(text("{{fee}}"), text("{{> two}}"))], ["two", doc(text("{{term}}"), text("{{> one}}"))]]);
    expect(fieldsBySection(doc(text("{{> one}}")), partials).map((use) => use.key)).toEqual(["fee", "term"]);
  });
});
