import { describe, expect, it } from "vitest";
import { hasNricShape } from "../../scripts/migration/migrate/transform/has-nric-shape";
import { jsonHasNricShape } from "../../scripts/migration/verify/compare/json-has-nric-shape";

describe("NRIC shape detection", () => {
  it("finds NRIC-shaped strings in text and JSON", () => {
    expect(hasNricShape("S8812345D")).toBe(true);
    expect(hasNricShape("AS8812345DX")).toBe(false);
    expect(jsonHasNricShape({ a: { b: ["x", "F1234567N"] } })).toBe(true);
    expect(jsonHasNricShape({ a: "clean" })).toBe(false);
    expect(jsonHasNricShape(null)).toBe(false);
  });
});
