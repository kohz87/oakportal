import { describe, expect, it } from "vitest";
import { countEntries } from "./count-entries";
import type { RepeatSection } from "./repeat-types";

function makeSection(fields: { key: string; type: string }[]): RepeatSection {
  return {
    start: { key: "start", type: "PAGE_BREAK", inputType: "repeat_start" },
    end: { key: "end", type: "PAGE_BREAK", inputType: "repeat_end" },
    startIndex: 0,
    endIndex: fields.length + 2,
    fields,
    settings: { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null },
  };
}

describe("countEntries", () => {
  it("takes the largest array length across answerable members without clamping", () => {
    const section = makeSection([
      { key: "name", type: "SHORT_TEXT" },
      { key: "email", type: "SHORT_TEXT" },
      { key: "note", type: "PARAGRAPH" },
      { key: "upload", type: "FILE_UPLOAD" },
    ]);
    expect(
      countEntries(section, {
        name: ["Ann", "Bo"],
        email: ["a@example.com", "b@example.com", "c@example.com"],
        note: ["x", "y", "z", "w"],
        upload: ["1", "2", "3", "4", "5"],
      }),
    ).toBe(3);
    expect(countEntries(section, { name: Array.from({ length: 55 }, () => "Ann") })).toBe(55);
  });

  it("counts a legacy flat scalar with content as 1 and blank/empty as 0", () => {
    const section = makeSection([{ key: "name", type: "SHORT_TEXT" }]);
    expect(countEntries(section, { name: "Ann" })).toBe(1);
    expect(countEntries(section, { name: "  " })).toBe(0);
    expect(countEntries(section, { name: [] })).toBe(0);
    expect(countEntries(section, {})).toBe(0);
  });

  it("distinguishes nested multiple-choice arrays from legacy flat arrays", () => {
    const section = makeSection([{ key: "roles", type: "MULTIPLE_CHOICE" }]);
    expect(countEntries(section, { roles: [["Director"], []] })).toBe(2);
    expect(countEntries(section, { roles: ["Director", "Shareholder"] })).toBe(1);
    expect(countEntries(section, { roles: [] })).toBe(0);
    expect(countEntries(section, { roles: [""] })).toBe(0);
  });
});
