import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { pruneEntryAnswers } from "./prune-entry-answers";
import type { RepeatSection, SectionField } from "./repeat-types";

function makeSection(fields: SectionField[]): RepeatSection {
  return {
    start: { key: "start", type: "PAGE_BREAK", inputType: "repeat_start" },
    end: { key: "end", type: "PAGE_BREAK", inputType: "repeat_end" },
    startIndex: 0,
    endIndex: fields.length + 2,
    fields,
    settings: { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null },
  };
}

describe("pruneEntryAnswers", () => {
  it("hides a member in entry 1 only based on that entry's own role", () => {
    const section = makeSection([
      { key: "role", type: "SINGLE_CHOICE" },
      { key: "licence", type: "SHORT_TEXT", condition: { fieldKey: "role", operator: "equals", value: "Director" } },
      { key: "note", type: "PARAGRAPH", condition: { fieldKey: "role", operator: "equals", value: "Director" } },
    ]);
    const answers = { role: ["Director", "Secretary"], licence: ["L1", "L2"] };
    const result = pruneEntryAnswers(section, answers, 2);
    expect(result.hidden).toEqual(new Set(["licence#1", "note#1"]));
    expect(answers).toEqual({ role: ["Director", "Secretary"], licence: ["L1", "L2"] });
  });

  it("applies top-level conditions to every entry", () => {
    const section = makeSection([
      { key: "detail", type: "SHORT_TEXT", condition: { fieldKey: "mode", operator: "equals", value: "full" } },
    ]);
    const result = pruneEntryAnswers(section, { mode: "basic", detail: ["a", "b"] }, 2);
    expect(result.hidden).toEqual(new Set(["detail#0", "detail#1"]));
  });

  it("chains hidden answers and supports is_visible inside an entry", () => {
    const section = makeSection([
      { key: "a", type: "SHORT_TEXT" },
      { key: "b", type: "SHORT_TEXT", condition: { fieldKey: "a", operator: "equals", value: "show" } },
      { key: "c", type: "SHORT_TEXT", condition: { fieldKey: "b", operator: "equals", value: "yes" } },
      { key: "d", type: "SHORT_TEXT", condition: { fieldKey: "c", operator: "is_visible" } },
    ]);
    const answers = { a: ["show", "show", "hide"], b: ["yes", "yes", "yes"], c: ["1", "2", "3"] };
    const result = pruneEntryAnswers(section, answers, 3);
    expect(result.hidden).toEqual(new Set(["b#2", "c#2", "d#2"]));
  });

  it("returns an empty set when entry count is 0 and is deterministic when run twice", () => {
    const section = makeSection([
      { key: "a", type: "SHORT_TEXT" },
      { key: "b", type: "SHORT_TEXT", condition: { fieldKey: "a", operator: "equals", value: "yes" } },
    ]);
    expect(pruneEntryAnswers(section, { a: ["no"] }, 0).hidden.size).toBe(0);

    fc.assert(
      fc.property(fc.array(fc.constantFrom("yes", "no"), { maxLength: 5 }), (aValues) => {
        const answers = { a: aValues };
        const first = pruneEntryAnswers(section, answers, aValues.length);
        const second = pruneEntryAnswers(section, answers, aValues.length);
        expect(first.hidden).toEqual(second.hidden);
      }),
    );
  });
});
