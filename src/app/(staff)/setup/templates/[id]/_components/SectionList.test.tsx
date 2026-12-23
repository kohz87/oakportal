import { Editor, type JSONContent } from "@tiptap/core";
import type { Editor as ReactEditor } from "@tiptap/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { pieceRanges } from "@/components/editor/piece-ranges";
import { putCursorIn } from "@/components/editor/put-cursor-in";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { SectionList } from "./SectionList";

vi.mock("../actions/get-clause-wording-action", () => ({ getClauseWordingAction: vi.fn() }));

describe("the section list of the template editor", () => {
  const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const section = (id: string, title: string, attrs: Partial<SectionAttrs>, text = "ZZ") => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content: [para(text)] });
  const YES_NO: FieldSpec[] = [{ key: "nominee", label: "Nominee", type: "boolean", choices: [], source: "set" }];

  // The list as it is drawn with the cursor in one part of the template.
  function draw(content: JSONContent[], at = 0, specs: FieldSpec[] = []): string {
    const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } });
    editor.view.dispatch(putCursorIn(editor.state.tr, pieceRanges(editor.state.doc)[at]!.from));
    return renderToStaticMarkup(<SectionList editor={editor as ReactEditor} specs={specs} partials={[{ name: "filing", label: "Filing with ACRA" }]} />);
  }
  const picks = (html: string) => [...html.matchAll(/aria-pressed="(true|false)">([^<]*)<span class="tpl-sec-use">([^<]*)</g)].map(([, on, name, use]) => [on === "true", name, use]);

  it("offers to make sections while there are none, with no settings", () => {
    const html = draw([para("ZZ")]);
    expect(html).toContain("This template is one piece");
    expect(html).toContain("Turn headings into sections");
    expect(html).toContain("Add section");
    expect(html).not.toContain("Section name");
  });

  it("lists each section with its use, rule and standard clause mark, and marks the one the cursor is in", () => {
    const rule = { field: "nominee", op: "equals", value: "Yes" } as const;
    const html = draw([section("a", "Opening", { use: "required" }), section("b", "Nominee director", { use: "off", rule }), section("c", "", {}, "{{> filing}}"), para("ZZ")], 1);
    expect(picks(html)).toEqual([
      [false, "Opening", "Required"],
      [true, "Nominee director", "Off by default · on when Nominee is Yes"],
      [false, "Untitled section", "On by default · standard clause"],
      [false, "Text outside the sections", "Always there"],
    ]);
    expect(html).toContain('value="Nominee director"');
    expect(html).not.toContain("Turn headings into sections");
  });

  it("shows whether the chosen section is numbered and starts a new page", () => {
    const switches = (attrs: Partial<SectionAttrs>) => [...draw([section("a", "ZZ", attrs)]).matchAll(/<input type="checkbox" role="switch"[^>]*>/g)].map(([input]) => input.includes('checked=""'));
    expect(switches({})).toEqual([false, false]);
    // Only a numbered section can have a full stop after its number.
    expect(switches({ numbered: true })).toEqual([true, false, false]);
    expect(switches({ numbered: true, numberStop: true })).toEqual([true, true, false]);
    expect(switches({ pageBreakBefore: true })).toEqual([false, true]);
    expect(draw([section("a", "ZZ", {})])).toContain("Number this section");
  });

  it("offers Yes and No for a yes or no question, and a test with words for any other", () => {
    const parts = (rule: SectionAttrs["rule"]) => [section("a", "ZZ", { use: "off", rule })];
    const yes = draw(parts({ field: "nominee", op: "equals", value: "No" }), 0, YES_NO);
    expect(yes).toContain('selected="">No</option>');
    expect(yes).not.toContain("Answer to compare");
    const words = draw(parts({ field: "bank", op: "equals", value: "ZZ Bank" }), 0, YES_NO);
    expect(words).toContain("Answer to compare");
    expect(words).toContain('value="ZZ Bank"');
    const type = draw(parts({ field: "company.entityType", op: "equals", value: "Private limited" }));
    expect(type).toContain('selected="">Private limited</option>');
    expect(type).not.toContain("Answer to compare");
    // A rule made before the question got its type still shows what it says.
    expect(draw(parts({ field: "nominee", op: "truthy" }), 0, YES_NO)).toContain("Anything but No or blank");
  });

  it("a required section offers no rule, and the ends of the list cannot move further", () => {
    const html = draw([section("a", "One", { use: "required" }), section("b", "Two", {})]);
    expect(html).not.toContain("Turn it on by a field");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*Up<\/button>/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*Down<\/button>/);
  });

  it("text outside the sections can be made one", () => {
    expect(draw([para("ZZ"), section("a", "One", {})])).toContain("Make it a section");
  });

  it("a section that is a standard clause says so by its name and offers an own copy; any other does not", () => {
    const parts = [section("a", "Filing", {}, "{{> filing}}"), section("b", "Fees", {})];
    const html = draw(parts);
    expect(html).toContain("This is the standard clause “Filing with ACRA”");
    expect(html).toContain("Make my own copy");
    expect(draw(parts, 1)).not.toContain("Make my own copy");
  });
});
