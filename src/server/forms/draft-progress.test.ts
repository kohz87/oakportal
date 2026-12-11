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
