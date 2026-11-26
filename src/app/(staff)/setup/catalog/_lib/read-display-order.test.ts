import { describe, expect, it } from "vitest";
import { readDisplayOrder } from "./read-display-order";

describe("readDisplayOrder", () => {
  it("treats blank as 0", () => {
    expect(readDisplayOrder("")).toBe(0);
  });
  it("reads numbers", () => {
    expect(readDisplayOrder("12")).toBe(12);
  });
  it("keeps non-numbers as text for the service to reject", () => {
    expect(readDisplayOrder("first")).toBe("first");
  });
});
