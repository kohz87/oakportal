import { describe, expect, it } from "vitest";
import { riskText } from "./risk-text";

describe("riskText", () => {
  it("adds the word risk to a rating", () => {
    expect(riskText("HIGH")).toBe("High risk");
    expect(riskText("LOW")).toBe("Low risk");
  });
  it("shows an unrated company as Not rated", () => {
    expect(riskText("NOT_RATED")).toBe("Not rated");
  });
});
