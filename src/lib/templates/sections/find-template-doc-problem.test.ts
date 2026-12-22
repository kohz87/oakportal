import { describe, expect, it } from "vitest";
import { templateInputSchema, partialInputSchema } from "@/server/templates/schemas";
import type { TiptapNode } from "../tiptap-types";
import { deadRefsNote } from "./dead-refs-note";
import { findTemplateDocProblem } from "./find-template-doc-problem";
import { newSectionAttrs } from "./new-section-attrs";
import type { SectionAttrs } from "./oak-node-schemas";
import { sectionClause } from "./section-clause";

const para = (value?: string): TiptapNode => ({ type: "paragraph", ...(value ? { content: [{ type: "text", text: value }] } : {}) });
const ref = (sectionId: string): TiptapNode => ({ type: "paragraph", content: [{ type: "oakRef", attrs: { sectionId } }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const section = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({
  type: "oakSection",
  attrs: { ...newSectionAttrs(id, "Part " + id, "on"), ...attrs },
  content,
});
const problem = (...content: TiptapNode[]) => findTemplateDocProblem(doc(...content));

describe("what a template save refuses", () => {
  it("nothing new in a template without sections", () => {
    for (const odd of [{ type: "somethingOld" }, para("{{#each officers as officer}}"), para("{{/each}}"), { type: "paragraph", extra: 1 } as TiptapNode]) {
      expect(problem(odd)).toBeNull();
    }
  });

  it("two sections with one id, a section in a section, and nodes the editor does not know", () => {
    expect(problem(section("a", [para("x")]), section("a", [para("y")]))).toBe("Two sections have the same id.");
    expect(problem(section("a", [section("b", [para("y")])]))).toBe("A section cannot sit inside another section or block.");
    expect(problem({ type: "blockquote", content: [section("b", [para("y")])] })).toBe("A section cannot sit inside another section or block.");
    expect(problem(section("a", [{ type: "image", attrs: { src: "x" } }]))).toContain("does not know");
    expect(problem({ type: "paragraph", content: [{ type: "oakField", attrs: { key: "fee", person: null } }] })).toContain("does not know");
    expect(problem(section("a", [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "highlight" }] }] }]))).toContain("does not know");
  });

  it("a rule that names no real field", () => {
    const withRule = (field: string) => problem(section("a", [para("{{#each people as person}}"), para("{{person.name}}"), para("{{/each}}")], { rule: { field, op: "truthy" } }));
    expect(withRule("nominee")).toBeNull();
    expect(withRule("company.entityType")).toBeNull();
    expect(withRule("company.nothing")).toBe("The rule of the section “Part a” uses company.nothing, which is not a field a rule can use.");
    expect(withRule("officer.name")).toContain("not a field");
    expect(withRule("person.name")).toContain("not a field");
  });

  it("a repeat that crosses a section border, with its place named", () => {
    const open = para("{{#each officers as officer}}");
    const close = para("{{/each}}");
    expect(problem(section("a", [open, open, close, close]))).toBeNull();
    expect(problem(section("a", [open]), section("b", [close]))).toBe(
      "In the section “Part a”, the repeat {{#each officers as officer}} does not end. A repeat must start and end in the same section.",
    );
    expect(problem(section("a", [para("x")]), section("b", [close]))).toContain("In the section “Part b”, {{/each}} ends a repeat");
    expect(problem(open, section("a", [para("x")]), close)).toContain("In the text outside the sections, the repeat");
  });

  it("the save schemas use the check, and a partial takes no sections or references", () => {
    const template = { name: "ZZ", category: "OTHER", pageSize: "A4" };
    const partial = { name: "zz", category: "OTHER" };
    const good = doc(section("a", [para("x")]), ref("a"));
    expect(templateInputSchema.parse({ ...template, contentJson: good }).contentJson).toEqual(good);
    expect(templateInputSchema.safeParse({ ...template, contentJson: doc(section("a", [para("{{/each}}")])) }).success).toBe(false);
    expect(partialInputSchema.safeParse({ ...partial, contentJson: good }).success).toBe(false);
    expect(partialInputSchema.safeParse({ ...partial, contentJson: doc(ref("a")) }).success).toBe(false);
    expect(partialInputSchema.safeParse({ ...partial, contentJson: doc(para("x")) }).success).toBe(true);
  });
});

describe("what a save says about references", () => {
  it("counts those whose section is gone", () => {
    const a = section("a", [para("x")]);
    expect(deadRefsNote(doc(a, ref("a")))).toBeNull();
    expect(deadRefsNote(doc(a, ref("b")))).toBe("1 reference points to a section that was deleted. It is marked in the text.");
    expect(deadRefsNote(doc(section("c", [ref("a"), ref("b")])))).toContain("2 references point to sections");
  });
});

describe("the standard clause mark", () => {
  it("is for a section that is one clause and nothing else", () => {
    expect(sectionClause(section("a", [para(), para("{{> filing}}"), para()]))).toBe("filing");
    expect(sectionClause(section("a", [para("{{> filing}}"), para("x")]))).toBeNull();
    expect(sectionClause(section("a", [para()]))).toBeNull();
  });
});
