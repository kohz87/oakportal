import { describe, expect, it } from "vitest";
import { askScoreAvailable } from "./ask-score-available";

describe("askScoreAvailable", () => {
  it("is on for everyone where Score is connected", () => {
    expect(askScoreAvailable(true, false)).toBe(true);
    expect(askScoreAvailable(true, true)).toBe(true);
  });
  it("is on where Score is not connected only for a person who can connect it, so Ctrl J is off for the rest", () => {
    expect(askScoreAvailable(false, true)).toBe(true);
    expect(askScoreAvailable(false, false)).toBe(false);
  });
});
