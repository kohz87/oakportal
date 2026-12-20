import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { dayOffset } from "./day-offset";

describe("dayOffset", () => {
  it("is zero with no offsets", () => {
    expect(dayOffset(readFieldValidation({}), "min", {})).toBe(0);
  });

  it("uses the plain offset, truncated", () => {
    expect(dayOffset(readFieldValidation({ minDateOffsetDays: 5 }), "min", {})).toBe(5);
    expect(dayOffset(readFieldValidation({ minDateOffsetDays: -3 }), "min", {})).toBe(-3);
    expect(dayOffset(readFieldValidation({ minDateOffsetDays: 2.9 }), "min", {})).toBe(2);
  });

  it("uses the conditional offset when its question has the matching answer", () => {
    const rules = readFieldValidation({
      minDateOffsetDays: 1,
      minDateOffsetDaysWhen: { fieldKey: "trip", equals: "return", offsetDays: 7 },
    });
    expect(dayOffset(rules, "min", { trip: "return" })).toBe(7);
  });

  it("keeps the plain offset when the conditional answer does not match", () => {
    const rules = readFieldValidation({
      minDateOffsetDays: 1,
      minDateOffsetDaysWhen: { fieldKey: "trip", equals: "return", offsetDays: 7 },
    });
    expect(dayOffset(rules, "min", { trip: "one way" })).toBe(1);
  });

  it("ignores a malformed conditional rule", () => {
    const base = { minDateOffsetDays: 2 };
    const nonStringEquals = readFieldValidation({ ...base, minDateOffsetDaysWhen: { fieldKey: "trip", equals: 1, offsetDays: 9 } });
    const noFieldKey = readFieldValidation({ ...base, minDateOffsetDaysWhen: { equals: "return", offsetDays: 9 } });
    const nanOffset = readFieldValidation({ ...base, minDateOffsetDaysWhen: { fieldKey: "trip", equals: "return", offsetDays: "x" } });
    const answers = { trip: "return" };
    expect(dayOffset(nonStringEquals, "min", answers)).toBe(2);
    expect(dayOffset(noFieldKey, "min", answers)).toBe(2);
    expect(dayOffset(nanOffset, "min", answers)).toBe(2);
  });

  it("never reads the other side's keys", () => {
    const rules = readFieldValidation({
      maxDateOffsetDays: 4,
      minDateOffsetDays: 1,
      maxDateOffsetDaysWhen: { fieldKey: "trip", equals: "return", offsetDays: 7 },
    });
    expect(dayOffset(rules, "min", { trip: "return" })).toBe(1);
    expect(dayOffset(rules, "max", { trip: "return" })).toBe(7);
  });
});
