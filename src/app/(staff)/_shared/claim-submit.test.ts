import { describe, expect, it } from "vitest";
import { claimSubmit } from "./claim-submit";

describe("claimSubmit", () => {
  it("lets the first submit through and holds the second until the guard is cleared", () => {
    const saving = { current: false };
    expect(claimSubmit(saving)).toBe(true);
    expect(claimSubmit(saving)).toBe(false);
    saving.current = false;
    expect(claimSubmit(saving)).toBe(true);
  });
});
