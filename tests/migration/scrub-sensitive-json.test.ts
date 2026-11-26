import { describe, expect, it } from "vitest";
import { scrubSensitiveJson } from "../../scripts/migration/migrate/transform/scrub-sensitive-json";
import { hasNricShape } from "../../scripts/migration/migrate/transform/has-nric-shape";
import { jsonHasNricShape } from "../../scripts/migration/verify/compare/json-has-nric-shape";

describe("scrubSensitiveJson (S6)", () => {
  it("drops ID-number keys at any depth", () => {
    const out = scrubSensitiveJson({
      name: "Mei Ling Tan",
      identificationNumber: "x",
      nested: { idNumber: "y", NRIC: "z", ok: 1 },
      list: [{ id_number: "q", keep: true }],
    });
    expect(out).toEqual({ name: "Mei Ling Tan", nested: { ok: 1 }, list: [{ keep: true }] });
  });

  it("masks NRIC/FIN-shaped strings, in any case, and leaves other text alone", () => {
    expect(scrubSensitiveJson("holder S8812345D and g1234567x, ref ABC12345")).toBe("holder [masked] and [masked], ref ABC12345");
    expect(scrubSensitiveJson({ lines: ["T0312345A", "plain"] })).toEqual({ lines: ["[masked]", "plain"] });
  });

  it("passes null, numbers and booleans through", () => {
    expect(scrubSensitiveJson(null)).toBeNull();
    expect(scrubSensitiveJson({ a: 1, b: false, c: null })).toEqual({ a: 1, b: false, c: null });
  });
});

describe("NRIC shape detection", () => {
  it("finds NRIC-shaped strings in text and JSON", () => {
    expect(hasNricShape("S8812345D")).toBe(true);
    expect(hasNricShape("AS8812345DX")).toBe(false);
    expect(jsonHasNricShape({ a: { b: ["x", "F1234567N"] } })).toBe(true);
    expect(jsonHasNricShape({ a: "clean" })).toBe(false);
    expect(jsonHasNricShape(null)).toBe(false);
  });
});
