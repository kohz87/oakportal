import { describe, expect, it } from "vitest";
import { buildDraftTitle } from "./build-draft-title";

describe("buildDraftTitle", () => {
  it("names the first template, the rest and the companies", () => {
    expect(buildDraftTitle(["Board resolution"], 1, 1)).toBe("Board resolution for 1 company");
    expect(buildDraftTitle(["Board resolution", "Letter"], 3, 2)).toBe("Board resolution + 2 more for 2 companies");
    expect(buildDraftTitle([], 0, 0)).toBe("Empty draft");
    expect(buildDraftTitle([], 0, 3)).toBe("Draft for 3 companies");
  });
});
