import { describe, expect, it } from "vitest";
import { riskLabel } from "./risk-label";

describe("riskLabel", () => {
  it("names each rating", () => {
    expect(riskLabel("LOW")).toBe("Low");
    expect(riskLabel("MEDIUM")).toBe("Medium");
    expect(riskLabel("HIGH")).toBe("High");
    expect(riskLabel("NOT_RATED")).toBe("Not rated");
  });
});
