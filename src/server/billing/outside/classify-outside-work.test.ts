import { describe, expect, it } from "vitest";
import { classifyOutsideWork } from "./classify-outside-work";

describe("classifyOutsideWork", () => {
  it("returns null when a fee line already covers the company", () => {
    expect(classifyOutsideWork({ hasActiveService: true, hasActiveFeeLine: true })).toBeNull();
  });

  it("suggests adding a fee when there is an active service without a fee line", () => {
    expect(classifyOutsideWork({ hasActiveService: true, hasActiveFeeLine: false })).toBe("Add fee");
  });

  it("suggests a review when no active service exists", () => {
    expect(classifyOutsideWork({ hasActiveService: false, hasActiveFeeLine: false })).toBe("Review");
  });
});
