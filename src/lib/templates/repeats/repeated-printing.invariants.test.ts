import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { renderTemplateBody } from "../render-template-body";
import { fieldsBySection } from "../sections/fields-by-section";
import { findTemplateDocProblem } from "../sections/find-template-doc-problem";
import { newSectionAttrs } from "../sections/new-section-attrs";
import type { SectionAttrs } from "../sections/oak-node-schemas";
import type { TiptapNode } from "../tiptap-types";
import type { RepeatRow } from "./repeat-row";
import { repeatListTag } from "./repeat-list-tag";

const para = (value: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: value }] });
const heading = (value: string): TiptapNode => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: value }] });
const ref = (sectionId: string): TiptapNode => ({ type: "paragraph", content: [{ type: "oakRef", attrs: { sectionId } }] });
const sign = (role = "Director", fields = ["signature", "name", "date"]): TiptapNode => ({ type: "oakSignature", attrs: { role, fields } });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const each = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, id, "on"), repeat: "directors", ...attrs }, content });
const director = (key: string, name: string, more: Record<string, string> = {}): RepeatRow => ({ key, values: { "director.name": name, "director.isCorporate": "", ...more } });
const print = (body: TiptapNode, rows: readonly RepeatRow[], ticks?: Record<string, boolean>, data: object = {}) => renderTemplateBody(body, { "repeat.directors": rows, ...data }, new Map(), "preview", ticks ? { person: ticks } : {});
const words = (html: string) => html.replaceAll("&nbsp;", ".").replace(/<br>/g, " ").replace(/<\/p>|<\/h2>/g, "|").replace(/<[^>]+>/g, "").replace(/_+/g, "_").replace(/\n/g, "");
const signKeys = (html: string) => [...html.matchAll(/data-sign="([^"]*)"/g)].map((match) => JSON.parse(match[1]!.replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">")) as { key: string; person: { key: string; name: string } | null });

const people = fc.uniqueArray(fc.tuple(fc.stringMatching(/^[a-z0-9]{1,6}$/), fc.constantFrom("ZZ Tan", "ZZ <Lim>", 'ZZ "Ong"', "ZZ Tan"), fc.constantFrom("", "Yes")), { maxLength: 12, selector: ([key]) => key }).map((list) => list.map(([key, name, corporate]) => director("officer:" + key, name, { "director.isCorporate": corporate })));

describe("a section repeated for each person", () => {
  it("prints 0, 1 and 12 copies, and each copy is its own numbered part on its own page", () => {
    const body = doc(each("consent", [heading("Consent"), para("I, {{director.name}}")], { numbered: true, pageBreakBefore: true }), para("End"));
    for (const count of [0, 1, 12]) {
      const html = print(body, Array.from({ length: count }, (_, i) => director("officer:" + i, "ZZ " + i)));
      expect(words(html)).toBe(Array.from({ length: count }, (_, i) => i + 1 + ".Consent|I, ZZ " + i + "|").join("") + "End|");
      expect(html.match(/break-before:page/g) ?? []).toHaveLength(count);
    }
  });

  it("prints neighbours together, person by person, and text between them parts them", () => {
    const rows = [director("officer:1", "A"), director("officer:2", "B")];
    const [one, two] = [each("one", [para("1{{director.name}}")]), each("two", [para("2{{director.name}}")])];
    expect(words(print(doc(one, two), rows))).toBe("1A|2A|1B|2B|");
    expect(words(print(doc(one, para("-"), two), rows))).toBe("1A|1B|-|2A|2B|");
    expect(words(print(doc(one, each("off", [para("x")], { use: "off" }), two), rows))).toBe("1A|2A|1B|2B|");
  });

  it("a rule per person says for whom, works in a required section, and asks nobody anything", () => {
    const company = each("company", [para("{{director.name}} Ltd")], { use: "required", rule: { field: "director.isCorporate", op: "truthy" } });
    const person = each("person", [para("{{director.name}} signs")], { rule: { field: "director.isCorporate", op: "equals", value: "" } });
    fc.assert(fc.property(people, (rows) => {
      const copies = words(print(doc(company, person), rows)).split("|").slice(0, -1);
      expect(copies).toHaveLength(rows.length);
      copies.forEach((copy, i) => expect(copy.endsWith(rows[i]!.values["director.isCorporate"] ? " Ltd" : " signs")).toBe(true));
    }));
    expect(fieldsBySection(doc(company, person))).toEqual([]);
    expect(findTemplateDocProblem(doc(company, person))).toBeNull();
  });

  it("a rule per person that names no field of that person is refused", () => {
    const withRule = (field: string) => findTemplateDocProblem(doc(each("a", [para("x")], { rule: { field, op: "truthy" } })));
    expect([withRule("director.isCorporate"), withRule("item.shares"), withRule("nominee")]).toEqual([null, null, null]);
    expect(withRule("director.nothing")).toContain("not a field a rule can use");
    expect(withRule("shareholder.name")).toContain("not a field a rule can use");
  });

  it("a reference to a section that prints for nobody is marked, and one that prints gives the first copy's number", () => {
    const body = doc(ref("a"), each("a", [heading("H {{director.name}}")], { numbered: true }));
    expect(print(body, [])).toContain("tpl-missing");
    expect(words(print(body, [director("officer:1", "A"), director("officer:2", "B")]))).toBe("1|1.H A|2.H B|");
  });

  it("resolutions are printed from the typed text, which is a question of the section", () => {
    const body = doc(each("r", [heading("{{resolution.heading}}"), para("{{resolution.wording}}")], { repeat: "resolutions", numbered: true }));
    expect(words(print(body, [], undefined, { "resolution.items": "## BANK\nOpen it.\n## FILING\nFile it." }))).toBe("1.BANK|Open it.|2.FILING|File it.|");
    expect(print(body, [])).toBe("");
    expect(fieldsBySection(body)).toEqual([{ key: "resolution.items", sections: ["r"], always: false, decides: [] }]);
  });

  it("every list has a tag that a Word template could have, and contact sections of one name share it", () => {
    fc.assert(fc.property(fc.string(), fc.stringMatching(/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/), (title, id) => {
      expect(repeatListTag({ id, title, repeat: "contacts" })).toMatch(/^repeat\.contacts\.[A-Za-z0-9_-]{1,80}$/);
      expect(repeatListTag({ id, title, repeat: "contacts" })).toBe(repeatListTag({ id, title: " " + title + " ", repeat: "contacts" }));
    }));
    expect(repeatListTag({ id: "x", title: "Authorised signers", repeat: "contacts" })).toBe("repeat.contacts.authorised-signers");
  });
});

describe("signature blocks", () => {
  it("each line has a key of its own that says who signs, also for two people of the same name", () => {
    fc.assert(fc.property(people, fc.integer({ min: 1, max: 3 }), (rows, count) => {
      const marks = signKeys(print(doc(each("s", Array.from({ length: count }, () => sign())), sign("Company secretary")), rows));
      expect(new Set(marks.map((mark) => mark.key)).size).toBe(marks.length);
      expect(marks.filter((mark) => mark.person)).toHaveLength(rows.length * count * 2);
      for (const mark of marks.filter((one) => one.person)) expect(rows.find((row) => row.key === mark.person!.key)?.values["director.name"]).toBe(mark.person!.name);
    }));
  });

  it("the keys of the others stay when a person joins or leaves, or a section is switched off", () => {
    fc.assert(fc.property(people, fc.nat(), fc.boolean(), (rows, at, on) => {
      const body = doc(each("x", [sign()]), each("s", [sign()]));
      const all = signKeys(print(body, rows)).map((mark) => mark.key);
      const left = rows.filter((_, i) => i !== at % Math.max(1, rows.length));
      const kept = signKeys(print(body, left, { x: on })).map((mark) => mark.key);
      expect(all).toEqual(expect.arrayContaining(kept));
    }));
  });

  it("prints the name when it is known, else a line for it, and fills the fields of the role", () => {
    const html = print(doc(sign("For {{company.name}} & {{fee}}", ["signature", "name"])), [], undefined, { company: { name: "ZZ Kopi" } });
    expect(words(html)).toBe("  _|Name: _|For ZZ Kopi &amp; {{fee}}|");
    expect(html).toMatch(/^<div style="break-inside:avoid">/);
    expect(fieldsBySection(doc(sign("For {{fee}}"))).map((use) => use.key)).toEqual(["fee"]);
    expect(renderTemplateBody(doc(sign("For {{fee}}")), {}, new Map(), "source")).not.toContain("data-sign");
  });
});
