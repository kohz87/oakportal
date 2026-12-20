import { describe, expect, it } from "vitest";
import { listSectionProblems } from "./list-section-problems";
import type { SectionField } from "./repeat-types";

const f = (key: string, type: string, extra: Partial<SectionField> = {}): SectionField => ({ key, type, label: key, ...extra });
const start = f("dirs", "PAGE_BREAK", { inputType: "repeat_start" });
const end = f("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" });

describe("listSectionProblems", () => {
  it("reports a start with no end", () => {
    expect(listSectionProblems([start, f("name", "SHORT_TEXT")])).toEqual([{ key: "dirs", text: "A repeating section has no end: dirs" }]);
  });

  it("reports an end with no start", () => {
    expect(listSectionProblems([f("name", "SHORT_TEXT"), end])).toEqual([{ key: "dirs_end", text: "A repeating section end has no start: dirs_end" }]);
  });

  it("reports an upload inside a section", () => {
    const problems = listSectionProblems([start, f("id", "FILE_UPLOAD", { label: "Passport" }), end]);
    expect(problems).toEqual([{ key: "id", text: "Passport cannot be used inside a repeating section." }]);
  });

  it("returns nothing for a clean form", () => {
    expect(listSectionProblems([f("a", "SHORT_TEXT"), start, f("name", "SHORT_TEXT"), end])).toEqual([]);
  });
});
