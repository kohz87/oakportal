import { describe, expect, it } from "vitest";
import { waitingForText } from "./waiting-for-text";

describe("waitingForText", () => {
  it("is null when nobody is waited for", () => {
    expect(waitingForText([])).toBeNull();
  });

  it("names one, two or three people", () => {
    expect(waitingForText(["A"])).toBe("Waiting for A");
    expect(waitingForText(["A", "B"])).toBe("Waiting for A and B");
    expect(waitingForText(["A", "B", "C"])).toBe("Waiting for A, B and C");
  });
});
