import { describe, expect, it } from "vitest";
import { shouldRestoreFocus } from "./should-restore-focus";

describe("shouldRestoreFocus", () => {
  it("restores after Hide now or Cancel", () => {
    expect(shouldRestoreFocus(true, false)).toBe(true);
  });

  it("restores when focus fell to the page", () => {
    expect(shouldRestoreFocus(false, true)).toBe(true);
  });

  it("does not steal focus from another control after a timeout or hidden tab", () => {
    expect(shouldRestoreFocus(false, false)).toBe(false);
  });
});
