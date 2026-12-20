import { describe, expect, it } from "vitest";
import { plainTextLabel } from "./plain-text-label";

describe("plainTextLabel", () => {
  it("drops tags and collapses spaces", () => {
    expect(plainTextLabel("<p>Common   <b>questions</b></p>")).toBe("Common questions");
  });
  it("falls back for an empty or missing label", () => {
    expect(plainTextLabel(null)).toBe("Untitled question");
    expect(plainTextLabel("  <br> ")).toBe("Untitled question");
    expect(plainTextLabel("", "Question")).toBe("Question");
  });
});
