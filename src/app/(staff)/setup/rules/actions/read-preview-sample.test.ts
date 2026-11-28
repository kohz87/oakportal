import { describe, expect, it } from "vitest";
import { readPreviewSample } from "./read-preview-sample";

describe("readPreviewSample", () => {
  it("reads the period, financial year end and incorporation date", () => {
    const data = new FormData();
    data.set("periodStart", "2026-01-01");
    data.set("periodEnd", "2026-12-31");
    data.set("fyeDay", "31");
    data.set("fyeMonth", "12");
    expect(readPreviewSample(data)).toEqual({
      periodStart: "2026-01-01", periodEnd: "2026-12-31", financialYearEnd: { day: 31, month: 12 }, incorporationDate: null,
    });
  });
  it("needs both parts of the financial year end", () => {
    const data = new FormData();
    data.set("fyeDay", "31");
    expect(() => readPreviewSample(data)).toThrow("Enter both a day and a month for the financial year end.");
  });
});
