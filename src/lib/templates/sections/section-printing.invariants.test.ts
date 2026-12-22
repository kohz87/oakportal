import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { wholeBlocks, anyBlocks } from "../../../../tests/helpers/template-doc-arbitraries";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { renderTemplateBody } from "../render-template-body";
import { renderTemplateHtml } from "../render-template-html";
import { templateFieldRefs } from "../template-field-refs";
import type { TiptapNode } from "../tiptap-types";
import { fieldsBySection } from "./fields-by-section";
import { findTemplateDocProblem } from "./find-template-doc-problem";
import { newSectionAttrs } from "./new-section-attrs";
import type { SectionAttrs } from "./oak-node-schemas";
import { splitByHeadings } from "./split-by-headings";

const DATA = { company: { name: "ZZ <Co>." }, officers: [{ name: "ZZ A" }, { name: "ZZ B" }], "meeting.date": "1 Dec 2026" };
const para = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", content });
const text = (value: string): TiptapNode => ({ type: "text", text: value });
const ref = (sectionId: string): TiptapNode => ({ type: "oakRef", attrs: { sectionId } });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const section = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({
  type: "oakSection",
  attrs: { ...newSectionAttrs(id, "Part " + id, "required"), ...attrs },
  content,
});
const print = (node: TiptapNode, ticks?: Parameters<typeof renderTemplateBody>[4]) =>
  renderTemplateBody(node, DATA, new Map([["clause", doc(para(text("Clause of {{company.name}}")))]]), "preview", ticks);
const source = (node: TiptapNode) => prepareTemplateWrite(node).content;
const counter = () => {
  let n = 0;
  return () => "s" + ++n;
};

describe("printing sections", () => {
  it("putting text into required sections changes nothing in print or in the stored HTML", () => {
    fc.assert(fc.property(wholeBlocks, wholeBlocks, (first, second) => {
      const flat = doc(...first, ...second);
      for (const parts of [doc(section("a", first), section("b", second)), doc(...first, section("b", second))]) {
        expect(print(parts)).toBe(print(flat));
        expect(source(parts)).toBe(source(flat));
      }
    }), { numRuns: 300 });
  });

  it("an off section prints nothing, and the rest prints as if it was never there", () => {
    fc.assert(fc.property(wholeBlocks, wholeBlocks, wholeBlocks, (first, second, third) => {
      const parts = doc(section("a", first), section("b", second, { use: "off" }), section("c", third));
      expect(print(parts)).toBe(print(doc(...first, ...third)));
      expect(print(parts, { person: { b: true } })).toBe(print(doc(...first, ...second, ...third)));
      expect(source(parts)).toBe(source(doc(...first, ...second, ...third)));
    }), { numRuns: 200 });
  });

  it("a repeat never reaches past its section", () => {
    const open = para(text("{{#each officers as officer}}"));
    const html = print(doc(section("a", [open]), section("b", [para(text("ZZ once")), para(text("{{/each}}"))])));
    expect(html.match(/ZZ once/g)).toHaveLength(1);
    expect(html).toContain("[unclosed repeat block: officers]");
  });

  it("the stored HTML, which holds every section, never prints in place of sections that are all off", () => {
    const parts = doc(section("a", [para(text("ZZ secret clause"))], { use: "off" }));
    const input = { contentJson: parts, contentHtml: source(parts), data: DATA, partials: [] };
    expect(renderTemplateHtml(input)).not.toContain("ZZ secret clause");
    expect(renderTemplateHtml({ ...input, ticks: { batch: { a: true } } })).toContain("ZZ secret clause");
  });

  it("a reference prints its section's name, and a marked note when that is off or deleted", () => {
    const parts = doc(section("a", [para(text("See "), ref("b"), text(", "), ref("gone"))]), section("b", [para(text("x"))], { use: "on", title: "Fees <b>" }));
    expect(print(parts)).toContain('<p>See Fees &lt;b&gt;, <span class="tpl-missing">[deleted section]</span></p>');
    expect(print(parts, { person: { b: false } })).toContain('<span class="tpl-missing">[section not used: Fees &lt;b&gt;]</span>');
    expect(source(parts)).toContain("See Fees &lt;b&gt;, <span>[deleted section]</span>");
  });
});

describe("turning headings into sections", () => {
  it("keeps every block, prints the same and can be saved, whatever the template", () => {
    fc.assert(fc.property(fc.oneof(wholeBlocks, anyBlocks), (blocks) => {
      const sections = splitByHeadings(doc(...blocks), counter());
      if (!sections) return;
      expect(sections.length).toBeGreaterThan(1);
      expect(sections.flatMap((one) => one.content ?? [])).toEqual(blocks);
      expect(sections.every((one) => (one.content ?? []).length > 0 && one.attrs.title !== "")).toBe(true);
      expect(print(doc(...sections))).toBe(print(doc(...blocks)));
    }), { numRuns: 500 });
    fc.assert(fc.property(wholeBlocks, (blocks) => {
      const sections = splitByHeadings(doc(...blocks), counter());
      if (sections) expect(findTemplateDocProblem(doc(...sections))).toBeNull();
    }), { numRuns: 300 });
  });

  it("cuts at the largest heading used twice, names each part and leaves a repeat whole", () => {
    const h = (level: number, value: string): TiptapNode => ({ type: "heading", attrs: { level }, content: [text(value)] });
    const titles = (...blocks: TiptapNode[]) => splitByHeadings(doc(...blocks), counter())?.map((one) => one.attrs.title);
    expect(titles(h(1, "Resolution of {{company.name}}"), para(text("x")), h(2, "Fees"), h(3, "Small"), h(2, "Term"))).toEqual(["Resolution of Company name", "Fees", "Term"]);
    expect(titles(para(text("Dear")), h(2, "Fees"))).toEqual(["Opening", "Fees"]);
    expect(titles(para(), h(2, "Fees"), h(2, "Term"))).toEqual(["Fees", "Term"]);
    expect(titles(para(text("{{#each officers as officer}}")), h(2, "One"), h(2, "Two"), para(text("{{/each}}")))).toBeUndefined();
    expect(titles(h(1, "Only"))).toBeUndefined();
    expect(titles(section("a", [h(2, "One")]), h(2, "Two"))).toBeUndefined();
    const long = titles(h(2, "a".repeat(199) + "😀"), h(2, "Term"));
    expect(long?.[0]).toBe("a".repeat(199));
  });
});

describe("the fields of a sectioned template", () => {
  it("are the fields of the same text without sections, each with the sections that hold it", () => {
    // templateFieldRefs leaves a repeat's own name out everywhere; fieldsBySection only inside the repeat.
    const plain = (keys: string[]) => keys.filter((key) => !key.startsWith("officer.")).sort();
    fc.assert(fc.property(wholeBlocks, wholeBlocks, wholeBlocks, (loose, first, second) => {
      const uses = fieldsBySection(doc(...loose, section("a", first), section("b", second)));
      const flat = doc(...loose, ...first, ...second);
      expect(uses.map((use) => use.key).sort()).toEqual(fieldsBySection(flat).map((use) => use.key).sort());
      expect(plain(uses.map((use) => use.key))).toEqual(plain(templateFieldRefs(flat).map((one) => one.key)));
      for (const use of uses) expect(use.always || use.sections.length > 0).toBe(true);
      expect(fieldsBySection(flat).every((use) => use.always && use.sections.length === 0)).toBe(true);
    }), { numRuns: 200 });
  });

  it("include a field that only a rule tests, but not the unused rule of a required section", () => {
    const rule = { field: "nominee", op: "truthy" as const };
    const parts = doc(
      section("a", [para(text("{{fee}} "), ref("b"), text(" {{term}}"))], { rule }),
      section("b", [para(text("{{fee}}"))], { use: "off", rule: { ...rule, field: "local" } }),
      para(text("{{term}}")),
    );
    expect(prepareTemplateWrite(parts).placeholders).toEqual([
      { type: "field", key: "fee", sections: ["a", "b"], always: false, decides: [] },
      { type: "field", key: "term", sections: ["a"], always: true, decides: [] },
      { type: "field", key: "local", sections: [], always: false, decides: ["b"], yesNo: true },
    ]);
  });

  it("text on both sides of a reference never joins into a field", () => {
    expect(templateFieldRefs(doc(para(text("{{fe"), ref("a"), text("e}}"))))).toEqual([]);
  });
});
