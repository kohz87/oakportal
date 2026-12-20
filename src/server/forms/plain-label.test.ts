import { describe, expect, it } from "vitest";
import { plainLabel } from "./plain-label";

describe("plainLabel", () => {
  it("strips tags and keeps their text", () => {
    expect(plainLabel("<p>Common <b>questions</b></p>")).toBe("Common questions");
  });

  it("gives the default fallback for null", () => {
    expect(plainLabel(null)).toBe("Untitled question");
  });

  it("decodes entities and trims spaces", () => {
    expect(plainLabel("  A&amp;B  ")).toBe("A&B");
  });

  it("drops script text, not only its tags", () => {
    expect(plainLabel("<script>x()</script>Hi")).toBe("Hi");
  });

  it("uses a custom fallback when the result is empty", () => {
    expect(plainLabel("   ", "Nothing here")).toBe("Nothing here");
  });
});
