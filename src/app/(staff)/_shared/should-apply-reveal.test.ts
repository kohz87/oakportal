import { describe, expect, it } from "vitest";
import { shouldApplyReveal } from "./should-apply-reveal";

describe("shouldApplyReveal", () => {
  it("applies the latest request while the reason step is open", () => {
    expect(shouldApplyReveal(3, 3, "asking")).toBe(true);
  });

  it("drops a reply after Cancel, a newer request or unmount", () => {
    expect(shouldApplyReveal(3, 3, "idle")).toBe(false);
    expect(shouldApplyReveal(3, 4, "asking")).toBe(false);
    expect(shouldApplyReveal(3, 3, "shown")).toBe(false);
  });
});
