import { describe, expect, it } from "vitest";
import { draftProgress } from "./draft-progress";

describe("draftProgress", () => {
  it("counts answerable questions only", () => {
    const fields = [
      { key: "a", type: "SHORT_TEXT" as const },
      { key: "b", type: "SHORT_TEXT" as const },
      { key: "intro", type: "PARAGRAPH" as const },
    ];
    expect(draftProgress(fields, { a: "Mei Ling" })).toBe(50);
    expect(draftProgress(fields, { a: "x", b: "y" })).toBe(100);
  });
  it("leaves a hidden question out of the share", () => {
    const fields = [
      { key: "kind", type: "SHORT_TEXT" as const },
      { key: "detail", type: "SHORT_TEXT" as const, condition: { fieldKey: "kind", operator: "equals", value: "Private" } },
    ];
    expect(draftProgress(fields, { kind: "Public" })).toBe(100);
  });
});


describe("draftProgress for a repeating section", () => {
  const fields = [
    { key: "name", type: "SHORT_TEXT" as const },
    { key: "dirs", type: "PAGE_BREAK" as const, inputType: "repeat_start" },
    { key: "dir_name", type: "SHORT_TEXT" as const },
    { key: "dirs_end", type: "PAGE_BREAK" as const, inputType: "repeat_end" },
  ];

  it("does not count a blank added entry as an answer", () => {
    expect(draftProgress(fields, { name: "Ann", dir_name: ["", ""] })).toBe(50);
    expect(draftProgress(fields, { name: "Ann", dir_name: ["", "Bo"] })).toBe(100);
  });
});
