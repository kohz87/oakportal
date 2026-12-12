import { describe, expect, it } from "vitest";
import { readDraftForm } from "./read-draft-form";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("readDraftForm", () => {
  it.each([
    ["a missing revision", {}],
    ["a zero revision", { revision: "0" }],
    ["a decimal revision", { revision: "1.5" }],
    ["a revision too large to store", { revision: "2147483648" }],
    ["a revision that is not a number", { revision: "x" }],
  ])("refuses %s", (_label, entries) => {
    expect(readDraftForm(form(entries))).toBeNull();
  });

  it("reads a whole revision", () => {
    expect(readDraftForm(form({ revision: "12" }))?.revision).toBe(12);
  });

  it("treats an absent picture as unchanged, an empty one as removed, and a value as new", () => {
    const absent = readDraftForm(form({ revision: "1" }));
    expect(absent?.signature).toBeUndefined();
    expect(readDraftForm(form({ revision: "1", signature: "" }))?.signature).toBeNull();
    expect(readDraftForm(form({ revision: "1", signature: "data:image/png;base64,AAAA" }))?.signature).toBe("data:image/png;base64,AAAA");
  });

  it("keeps only the field answers, under their ids", () => {
    const read = readDraftForm(form({ revision: "1", "field-f1": "Made-up text", other: "ignored" }));
    expect(read?.fields).toEqual({ f1: "Made-up text" });
  });
});
