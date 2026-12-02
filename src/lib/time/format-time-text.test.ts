import { describe, expect, it } from "vitest";
import { formatTimeText } from "./format-time-text";

describe("formatTimeText", () => {
  it("prints every accepted way of typing a time in one format", () => {
    for (const typed of ["2.30 p.m.", "2:30pm", "14:30", "1430 hrs", "2.30 PM"]) expect(formatTimeText(typed)).toBe("2:30 pm");
  });
  it("handles morning, noon and midnight", () => {
    expect(formatTimeText("9am")).toBe("9:00 am");
    expect(formatTimeText("12:00")).toBe("12:00 pm");
    expect(formatTimeText("00:05")).toBe("12:05 am");
  });
  it("leaves text that is not a time as it was", () => {
    expect(formatTimeText("abc")).toBe("abc");
    expect(formatTimeText("")).toBe("");
  });
});
