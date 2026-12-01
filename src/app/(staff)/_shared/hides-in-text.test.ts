import { describe, expect, it } from "vitest";
import { hidesInText } from "./hides-in-text";

describe("hidesInText", () => {
  it("spells out seconds and is singular for one", () => {
    expect(hidesInText(30)).toBe("Hides in 30 seconds");
    expect(hidesInText(1)).toBe("Hides in 1 second");
  });
});
