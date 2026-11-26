import { describe, expect, it } from "vitest";
import { describeApplicability } from "./describe-applicability";

describe("describeApplicability", () => {
  it("reads an empty or ALL definition as every eligible company", () => {
    expect(describeApplicability({})).toBe("All eligible companies");
    expect(describeApplicability({ schemaVersion: 1, kind: "ALL", conditions: [] })).toBe("All eligible companies");
  });
});
