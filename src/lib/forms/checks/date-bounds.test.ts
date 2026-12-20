import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { dateBounds } from "./date-bounds";

const today = "2026-12-20";

describe("dateBounds", () => {
  it("uses only the fixed bounds", () => {
    const rules = readFieldValidation({ minDate: "2026-01-01", maxDate: "2026-12-31" });
    expect(dateBounds(rules, {}, today)).toEqual({ min: "2026-01-01", max: "2026-12-31" });
  });

  it("uses only the relative bounds", () => {
    const rules = readFieldValidation({ minDateFieldKey: "start", maxDateFieldKey: "start", maxDateOffsetDays: 10 });
    expect(dateBounds(rules, { start: "2027-01-05" }, today)).toEqual({ min: "2027-01-05", max: "2027-01-15" });
  });

  it("keeps the later minimum and the earlier maximum when both kinds are set", () => {
    const rules = readFieldValidation({
      minDate: "2027-01-10",
      maxDate: "2027-02-01",
      minDateFieldKey: "start",
      maxDateFieldKey: "start",
      maxDateOffsetDays: 3,
    });
    // The relative minimum is 2027-01-05 (earlier), so the fixed 2027-01-10 wins; the relative maximum 2027-01-08 beats 2027-02-01.
    expect(dateBounds(rules, { start: "2027-01-05" }, today)).toEqual({ min: "2027-01-10", max: "2027-01-08" });
  });

  it("reads today as the day given", () => {
    expect(dateBounds(readFieldValidation({ minDate: "today" }), {}, today)).toEqual({ min: today });
  });

  it("is empty with no rules", () => {
    expect(dateBounds(readFieldValidation({}), {}, today)).toEqual({});
  });

  it("changes with the reference answer", () => {
    const rules = readFieldValidation({ minDateFieldKey: "start" });
    expect(dateBounds(rules, { start: "2027-01-05" }, today).min).toBe("2027-01-05");
    expect(dateBounds(rules, { start: "2027-03-01" }, today).min).toBe("2027-03-01");
  });
});
