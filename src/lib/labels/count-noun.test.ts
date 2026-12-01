import { describe, expect, it } from "vitest";
import { countNoun } from "./count-noun";

describe("countNoun", () => {
  it("uses the singular for exactly one", () => {
    expect(countNoun(1, "document")).toBe("1 document");
  });
  it("adds s for any other count, including zero", () => {
    expect(countNoun(0, "document")).toBe("0 documents");
    expect(countNoun(3, "document")).toBe("3 documents");
  });
  it("takes a given plural", () => {
    expect(countNoun(1, "history entry", "history entries")).toBe("1 history entry");
    expect(countNoun(2, "history entry", "history entries")).toBe("2 history entries");
  });
});
