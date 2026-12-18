import { describe, expect, it } from "vitest";
import { ownerToastText } from "./owner-toast-text";

describe("ownerToastText", () => {
  it("names the new owner", () => {
    expect(ownerToastText("u2", "ZZ UX TEST Two", "u1")).toBe("Owner changed to ZZ UX TEST Two");
  });
  it("says the owner was cleared for Unassigned", () => {
    expect(ownerToastText("", "Unassigned", "u1")).toBe("Owner cleared");
  });
  // Regression: picking the owner already set toasted "Owner changed" although nothing changed.
  it("says nothing when the owner picked is the one already set", () => {
    expect(ownerToastText("u1", "ZZ UX TEST One", "u1")).toBeNull();
    expect(ownerToastText("", "Unassigned", null)).toBeNull();
  });
  // Regression: choosing yourself read "Owner changed to Name (you)".
  it("leaves the (you) mark out of the toast", () => {
    expect(ownerToastText("u2", "ZZ UX TEST Two (you)", "u1")).toBe("Owner changed to ZZ UX TEST Two");
  });
});
