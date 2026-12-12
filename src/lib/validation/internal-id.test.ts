import { describe, expect, it } from "vitest";
import { INTERNAL_ID_MESSAGE, internalId } from "./internal-id";

// A schema for internal IDs: long enough for SharePoint library IDs, and refusals never show a length.
describe("internalId", () => {
  const schema = internalId(512);

  it("accepts an ID of exactly the maximum and trims it", () => {
    expect(schema.parse("  " + "x".repeat(512) + "  ")).toBe("x".repeat(512));
  });

  it.each([
    ["an empty text", ""],
    ["one character over the maximum", "x".repeat(513)],
    ["nothing at all", undefined],
    ["a number", 42],
  ])("refuses %s with the plain sentence only", (_label, value) => {
    const result = schema.safeParse(value);
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => issue.message)).toEqual([INTERNAL_ID_MESSAGE]);
  });
});
