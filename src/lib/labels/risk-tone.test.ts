import { describe, expect, it } from "vitest";
import { riskTone } from "./risk-tone";

describe("riskTone", () => {
  it("colours each rating", () => {
    expect(riskTone("LOW")).toBe("green");
    expect(riskTone("MEDIUM")).toBe("amber");
    expect(riskTone("HIGH")).toBe("red");
    expect(riskTone("NOT_RATED")).toBe("grey");
  });
  it("falls back to grey for an unknown value", () => {
    expect(riskTone("SEVERE")).toBe("grey");
    expect(riskTone("")).toBe("grey");
  });
});
