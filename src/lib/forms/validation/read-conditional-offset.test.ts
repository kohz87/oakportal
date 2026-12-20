import { describe, expect, it } from "vitest";
import { readConditionalOffset } from "@/lib/forms/validation/read-conditional-offset";

const GOOD = { fieldKey: "start_date", equals: "Yes", offsetDays: 7 };

describe("readConditionalOffset", () => {
  it.each([
    ["missing", undefined],
    ["a string", "x"],
    ["a number", 5],
    ["a boolean", true],
    ["an array", [GOOD]],
    ["null", null],
    ["a record without fieldKey", { equals: "Yes", offsetDays: 7 }],
    ["a record without equals", { fieldKey: "a", offsetDays: 7 }],
    ["a record without offsetDays", { fieldKey: "a", equals: "Yes" }],
    ["an offsetDays string", { ...GOOD, offsetDays: "7" }],
    ["a blank fieldKey", { ...GOOD, fieldKey: "   " }],
    ["an empty equals", { ...GOOD, equals: "" }],
    ["an equals of 201 characters", { ...GOOD, equals: "e".repeat(201) }],
    ["a fieldKey of 121 characters", { ...GOOD, fieldKey: "k".repeat(121) }],
    ["an offsetDays above 3650", { ...GOOD, offsetDays: 3651 }],
    ["an offsetDays below -3650", { ...GOOD, offsetDays: -3651 }],
    ["an offsetDays of NaN", { ...GOOD, offsetDays: Number.NaN }],
  ])("gives null for %s", (_label, raw) => {
    expect(readConditionalOffset(raw)).toBeNull();
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives null for %j", (raw) => {
    expect(readConditionalOffset(raw)).toBeNull();
  });

  it("keeps the boundary values of offsetDays", () => {
    expect(readConditionalOffset({ ...GOOD, offsetDays: 3650 })?.offsetDays).toBe(3650);
    expect(readConditionalOffset({ ...GOOD, offsetDays: -3650 })?.offsetDays).toBe(-3650);
  });

  it("keeps the boundary lengths of equals and fieldKey", () => {
    expect(readConditionalOffset({ ...GOOD, equals: "e".repeat(200) })?.equals).toBe("e".repeat(200));
    expect(readConditionalOffset({ ...GOOD, fieldKey: "k".repeat(120) })?.fieldKey).toBe("k".repeat(120));
  });

  it("truncates offsetDays toward zero", () => {
    expect(readConditionalOffset({ ...GOOD, offsetDays: 7.9 })?.offsetDays).toBe(7);
    expect(readConditionalOffset({ ...GOOD, offsetDays: -7.9 })?.offsetDays).toBe(-7);
  });

  it("trims fieldKey and keeps equals as stored", () => {
    expect(readConditionalOffset({ ...GOOD, fieldKey: "  start_date ", equals: " Yes " })).toEqual({
      fieldKey: "start_date",
      equals: " Yes ",
      offsetDays: 7,
    });
  });

  it("returns a fresh object and leaves the input unchanged", () => {
    const input = Object.freeze({ ...GOOD });
    const result = readConditionalOffset(input);
    expect(result).not.toBe(input);
    expect(input).toEqual(GOOD);
  });
});
