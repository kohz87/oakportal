import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { templateRows } from "./template-rows";

describe("the rows of a template's list of sections", () => {
  const line = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
  const section = (attrs: Partial<SectionAttrs>, ...content: JSONContent[]): JSONContent => ({ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "on"), ...attrs }, content });
  const library = [
    { name: "zz_bank", label: "ZZ Bank", heading: "BANK", kind: "resolution" },
    { name: "zz_scope", label: "ZZ Scope", heading: null, kind: "scope" },
  ] as unknown as LibrarySection[];
  const rows = (...content: JSONContent[]) => templateRows(new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } }).state, library);

  it("say what a section is and what decides that it prints, in few words", () => {
    const seen = rows(
      section({ id: "a", use: "required" }, line("ZZ")),
      section({ id: "b", numbered: true }, line("BANK"), line("{{> zz_bank}}")),
      section({ id: "c", use: "off" }, line("ZZ")),
      section({ id: "d", use: "off", numbered: true, rule: { field: "nominee", op: "equals", value: "Yes" } }, line("ZZ")),
      section({ id: "e", use: "required", numbered: true, repeat: "directors" }, line("ZZ")),
      section({ id: "f" }, line("{{> zz_scope}}")),
    );
    expect(seen.map(({ number, about, always, on }) => [number, about, always, on])).toEqual([
      [null, "", true, true],
      ["1.", "Numbered resolution", false, true],
      [null, "Off", false, false],
      [null, "Numbered resolution, off, on when Nominee is Yes", false, false],
      ["2.", "Numbered resolution, for each director", true, true],
      [null, "Scope of work", false, true],
    ]);
  });

  it("name the field of a rule as it is called now", () => {
    const state = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", attrs: { fields: [{ key: "nominee", label: "Stands in for", type: "text" }] }, content: [section({ id: "a", use: "off", rule: { field: "nominee", op: "equals", value: "Yes" } }, line("ZZ"))] } }).state;
    expect(templateRows(state, library)[0]!.about).toBe("Off, on when Stands in for is Yes");
  });

  it("show a numbered heading and what stands under it for each person as one", () => {
    const seen = rows(section({ id: "a", title: "ZZ Appointment", numbered: true }, line("ZZ APPOINTMENT")), section({ id: "b", title: "ZZ to be appointed", repeat: "directors", partOf: "a" }, line("ZZ")), section({ id: "c", title: "ZZ Next", numbered: true }, line("ZZ")));
    expect(seen.map(({ name, number, about, nodes }) => [name, number, about, nodes.length])).toEqual([["ZZ Appointment", "1.", "Numbered resolution, for each director", 2], ["ZZ Next", "2.", "Numbered resolution", 1]]);
  });

  it("tell one that follows the library whole from one that has words of its own beside it, or that follows what is gone", () => {
    const seen = rows(section({ id: "a" }, line("BANK"), line("{{> zz_bank}}")), section({ id: "b" }, line("ZZ mine"), line("{{> zz_bank}}")), section({ id: "c" }, line("{{> zz_gone}}")), section({ id: "d" }, line("ZZ")));
    expect(seen.map(({ link, links }) => [link, links])).toEqual([["zz_bank", ["zz_bank"]], [null, ["zz_bank"]], ["zz_gone", ["zz_gone"]], [null, []]]);
  });
});
