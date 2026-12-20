import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { relativeDayBound } from "./relative-day-bound";

const from = (raw: Record<string, unknown>) => readFieldValidation({ minDateFieldKey: "start", ...raw });

describe("relativeDayBound", () => {
  it("is the reference day itself with no offsets", () => {
    expect(relativeDayBound(from({}), "min", { start: "2027-01-10" })).toBe("2027-01-10");
  });

  it("adds days", () => {
    expect(relativeDayBound(from({ minDateOffsetDays: 5 }), "min", { start: "2027-01-10" })).toBe("2027-01-15");
  });

  it("subtracts a month", () => {
    expect(relativeDayBound(from({ minDateOffsetMonths: -1 }), "min", { start: "2027-01-10" })).toBe("2026-12-10");
  });

  it("clamps 31 January plus a month to the end of February", () => {
    expect(relativeDayBound(from({ minDateOffsetMonths: 1 }), "min", { start: "2027-01-31" })).toBe("2027-02-28");
    expect(relativeDayBound(from({ minDateOffsetMonths: 1 }), "min", { start: "2028-01-31" })).toBe("2028-02-29");
  });

  it("adds months first, then days", () => {
    const rules = from({ minDateOffsetMonths: 1, minDateOffsetDays: 2 });
    expect(relativeDayBound(rules, "min", { start: "2027-01-31" })).toBe("2027-03-02");
  });

  it("is undefined when the reference is blank, text or not a real day", () => {
    const rules = from({});
    expect(relativeDayBound(rules, "min", { start: "" })).toBeUndefined();
    expect(relativeDayBound(rules, "min", { start: "abc" })).toBeUndefined();
    expect(relativeDayBound(rules, "min", { start: "2026-02-30" })).toBeUndefined();
  });

  it("is undefined with no reference field", () => {
    expect(relativeDayBound(readFieldValidation({ minDateOffsetDays: 3 }), "min", { start: "2027-01-10" })).toBeUndefined();
  });

  it("uses the conditional offset when it matches", () => {
    const rules = from({ minDateOffsetDays: 1, minDateOffsetDaysWhen: { fieldKey: "trip", equals: "return", offsetDays: 9 } });
    expect(relativeDayBound(rules, "min", { start: "2027-01-10", trip: "return" })).toBe("2027-01-19");
  });

  it("is undefined for a year outside 0100 to 9999", () => {
    expect(relativeDayBound(from({ minDateOffsetDays: -1 }), "min", { start: "0100-01-01" })).toBeUndefined();
    expect(relativeDayBound(from({ minDateOffsetDays: 1 }), "min", { start: "9999-12-31" })).toBeUndefined();
  });
});
