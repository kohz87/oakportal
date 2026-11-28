import { describe, expect, it } from "vitest";
import { fyeValueLabel } from "./fye-value-label";

describe("fyeValueLabel", () => {
  it("labels an unlisted year end", () => {
    expect(fyeValueLabel("2-29")).toBe("29 Feb");
    expect(fyeValueLabel("6-15")).toBe("15 Jun");
  });
});
