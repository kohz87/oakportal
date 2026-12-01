import { describe, expect, it } from "vitest";
import { fieldCountText } from "./field-count-text";

describe("fieldCountText", () => {
  it("uses the singular for one", () => {
    expect(fieldCountText(1)).toBe("1 field");
  });
  it("uses the plural otherwise", () => {
    expect(fieldCountText(0)).toBe("0 fields");
    expect(fieldCountText(12)).toBe("12 fields");
  });
});
