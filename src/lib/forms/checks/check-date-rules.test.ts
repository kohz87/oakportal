import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { checkDateRules } from "./check-date-rules";

const today = "2026-12-20";

describe("checkDateRules", () => {
  it("passes a blank answer", () => {
    expect(checkDateRules(readFieldValidation({ minDate: "today" }), "", {}, today)).toBeNull();
  });

  it("refuses a day that does not exist", () => {
    expect(checkDateRules(readFieldValidation({}), "2026-02-30", {}, today)).toBe("Enter a real date, for example 25 Nov 2026.");
  });

  it("refuses a date that is not ISO with the real-date message", () => {
    expect(checkDateRules(readFieldValidation({}), "26/12/2026", {}, today)).toBe("Enter a real date, for example 25 Nov 2026.");
  });

  it("accepts a date on the minimum and refuses the day before", () => {
    const rules = readFieldValidation({ minDate: "2026-12-25" });
    expect(checkDateRules(rules, "2026-12-25", {}, today)).toBeNull();
    expect(checkDateRules(rules, "2026-12-24", {}, today)).toBe("Choose 25 Dec 2026 or later.");
  });

  it("refuses a date after the maximum", () => {
    const rules = readFieldValidation({ maxDate: "2026-12-31" });
    expect(checkDateRules(rules, "2027-01-01", {}, today)).toBe("Choose 31 Dec 2026 or earlier.");
  });

  it("skips only the minimum for a partial draft", () => {
    const rules = readFieldValidation({ minDate: "2026-12-25", maxDate: "2026-12-31" });
    expect(checkDateRules(rules, "2026-12-01", {}, today, true)).toBeNull();
    expect(checkDateRules(rules, "2027-01-01", {}, today, true)).toBe("Choose 31 Dec 2026 or earlier.");
  });

  it("uses a relative bound from the answers", () => {
    const rules = readFieldValidation({ minDateFieldKey: "start", minDateOffsetDays: 2 });
    // Two days after the reference: 10 Jan allows 12 Jan and later.
    expect(checkDateRules(rules, "2027-01-12", { start: "2027-01-10" }, today)).toBeNull();
    expect(checkDateRules(rules, "2027-01-11", { start: "2027-01-10" }, today)).toBe("Choose 12 Jan 2027 or later.");
    expect(checkDateRules(rules, "2027-01-13", { start: "2027-01-12" }, today)).toBe("Choose 14 Jan 2027 or later.");
  });

  it("applies no relative bound when the reference is missing", () => {
    const rules = readFieldValidation({ minDateFieldKey: "start", minDateOffsetDays: 2 });
    expect(checkDateRules(rules, "2027-01-01", {}, today)).toBeNull();
  });
});
