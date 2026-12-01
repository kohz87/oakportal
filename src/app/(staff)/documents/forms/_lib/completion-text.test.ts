import { describe, expect, it } from "vitest";
import { completionText } from "./completion-text";

describe("completionText", () => {
  it("says no responses yet for a form nobody has finished", () => {
    expect(completionText(0, null)).toBe("No responses yet");
    expect(completionText(0, 0)).toBe("No responses yet");
  });
  it("shows the percentage once there are responses", () => {
    expect(completionText(3, 40)).toBe("40% completion");
  });
});
