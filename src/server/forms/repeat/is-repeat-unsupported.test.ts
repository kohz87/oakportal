import { describe, expect, it } from "vitest";
import { isRepeatUnsupported } from "./is-repeat-unsupported";

describe("isRepeatUnsupported", () => {
  it("returns true for the four unsupported answerable types", () => {
    expect(isRepeatUnsupported("FILE_UPLOAD")).toBe(true);
    expect(isRepeatUnsupported("SIGNATURE")).toBe(true);
    expect(isRepeatUnsupported("COMPANY_NAME_CHECK")).toBe(true);
    expect(isRepeatUnsupported("HIDDEN")).toBe(true);
  });

  it("returns false for supported types and static types", () => {
    expect(isRepeatUnsupported("SHORT_TEXT")).toBe(false);
    expect(isRepeatUnsupported("DROPDOWN")).toBe(false);
    expect(isRepeatUnsupported("MULTIPLE_CHOICE")).toBe(false);
    expect(isRepeatUnsupported("PARAGRAPH")).toBe(false);
  });
});
