import { describe, expect, it } from "vitest";
import { formatFieldValue } from "./format-field-value";

describe("formatFieldValue", () => {
  it("prints a date day first, with its ISO date", () => {
    expect(formatFieldValue("2026-12-01", "date")).toEqual({ text: "1 Dec 2026", iso: "2026-12-01" });
    expect(formatFieldValue("1 Dec 2026", "date")).toEqual({ text: "1 Dec 2026", iso: "2026-12-01" });
  });

  it("prints a time the way a sentence reads it", () => {
    expect(formatFieldValue("14:30", "time").text).toBe("2:30 pm");
  });

  it("prints a number as typed unless it is a count", () => {
    expect(formatFieldValue("2026", "number").text).toBe("2026");
    expect(formatFieldValue("123456", "number").text).toBe("123456");
    expect(formatFieldValue("3500", "number", { group: true }).text).toBe("3,500");
  });

  it("groups amounts", () => {
    expect(formatFieldValue("1", "currency").text).toBe("1.00");
    expect(formatFieldValue("1,000.5", "currency").text).toBe("1,000.50");
    expect(formatFieldValue("S$1000", "currency").text).toBe("S$1,000.00");
    expect(formatFieldValue("12345678901234567.5", "number", { group: true }).text).toBe("12,345,678,901,234,567.5");
  });

  it("prints unreadable values as typed", () => {
    expect(formatFieldValue("abc", "date").text).toBe("abc");
    expect(formatFieldValue("abc", "number").text).toBe("abc");
    expect(formatFieldValue("abc", "currency").text).toBe("abc");
  });

  it("prints a blank value as blank", () => {
    expect(formatFieldValue("   ", "currency")).toEqual({ text: "" });
  });

  it("prints yes and no as words", () => {
    expect(formatFieldValue("yes", "boolean").text).toBe("Yes");
    expect(formatFieldValue("1", "boolean").text).toBe("Yes");
    expect(formatFieldValue("false", "boolean").text).toBe("No");
    expect(formatFieldValue("maybe", "boolean").text).toBe("maybe");
  });

  it("prints a fee with its currency, and leaves a printed fee as it is", () => {
    expect(formatFieldValue("2400", "fee").text).toBe("S$2,400.00");
    for (const printed of ["S$2,400.00", "USD 12.50"]) expect(formatFieldValue(printed, "fee").text).toBe(printed);
  });
});
