import { describe, expect, it } from "vitest";
import { resolveParameterValues } from "./resolve-parameter-values";

const DEFS = [
  { key: "ya", isRequired: true, defaultValue: undefined },
  { key: "tier", isRequired: false, defaultValue: "STANDARD" },
  { key: "rate", isRequired: true, defaultValue: null },
];

describe("resolveParameterValues", () => {
  it("prefers an explicit value, then the variant default, then the definition default", () => {
    const out = resolveParameterValues(DEFS, { tier: "PREMIUM" }, { ya: 2026, rate: 3 });
    expect(out.values).toEqual({ ya: 2026, tier: "PREMIUM", rate: 3 });
    expect(out.provenance).toEqual({ ya: "STAFF", tier: "VARIANT", rate: "STAFF" });
    expect(out.missing).toEqual([]);
  });

  it("uses the definition default when nothing else is given", () => {
    const out = resolveParameterValues(DEFS, {}, { ya: 2026, rate: 3 });
    expect(out.values.tier).toBe("STANDARD");
    expect(out.provenance.tier).toBe("DEFAULT");
  });

  it("reports required keys with no value as missing", () => {
    const out = resolveParameterValues(DEFS, {}, { rate: "" });
    expect(out.missing).toEqual(["ya", "rate"]);
  });

  it("ignores keys that have no definition", () => {
    const out = resolveParameterValues(DEFS, {}, { ya: 2026, rate: 1, unknownKey: true });
    expect(out.values).not.toHaveProperty("unknownKey");
  });
});
