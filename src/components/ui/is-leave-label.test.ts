import { describe, expect, it } from "vitest";
import { isLeaveLabel } from "./is-leave-label";

describe("isLeaveLabel", () => {
  it("knows the ways out of a dialog", () => {
    expect(isLeaveLabel("Cancel")).toBe(true);
    expect(isLeaveLabel("  close ")).toBe(true);
  });
  it("leaves every other button alone", () => {
    expect(isLeaveLabel("Cancel request")).toBe(false);
    expect(isLeaveLabel("Add officer")).toBe(false);
    expect(isLeaveLabel("")).toBe(false);
  });
});
