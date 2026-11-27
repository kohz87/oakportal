import { describe, expect, it } from "vitest";
import { shouldSubmitBizfile } from "./should-submit-bizfile";

describe("shouldSubmitBizfile", () => {
  it("waits for a company when a file is chosen first, and sends once the company is picked", () => {
    expect(shouldSubmitBizfile("", true)).toBe(false);
    expect(shouldSubmitBizfile("clx1", true)).toBe(true);
  });
  it("does nothing without a file", () => {
    expect(shouldSubmitBizfile("clx1", false)).toBe(false);
  });
});
