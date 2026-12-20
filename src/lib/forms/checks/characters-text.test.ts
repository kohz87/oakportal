import { describe, expect, it } from "vitest";
import { charactersText } from "./characters-text";

describe("charactersText", () => {
  it("uses the singular for one", () => {
    expect(charactersText(1)).toBe("1 character");
  });

  it("uses the plural otherwise", () => {
    expect(charactersText(0)).toBe("0 characters");
    expect(charactersText(2)).toBe("2 characters");
  });
});
