import { describe, expect, it } from "vitest";
import { ssicLine } from "./ssic-line";

describe("ssicLine", () => {
  it("joins the label, code and description", () => {
    expect(ssicLine("Primary", "73100", "Advertising activities")).toBe("Primary · 73100 Advertising activities");
  });

  it("shows a code alone or a description alone", () => {
    expect(ssicLine("Primary", "73100", null)).toBe("Primary · 73100");
    expect(ssicLine("Primary", null, "Advertising activities")).toBe("Primary · Advertising activities");
  });

  it("gives null when neither is set, blank or only spaces", () => {
    expect(ssicLine("Primary", null, null)).toBeNull();
    expect(ssicLine("Primary", "", "")).toBeNull();
    expect(ssicLine("Primary", "  ", " \t ")).toBeNull();
    expect(ssicLine("Primary", undefined, undefined)).toBeNull();
  });
});
