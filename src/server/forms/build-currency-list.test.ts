import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCurrencyList } from "./build-currency-list";

describe("buildCurrencyList", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('contains SGD with the label "SGD - Singapore Dollar" (name from Intl, so assert startsWith "SGD - ")', () => {
    const sgd = buildCurrencyList().find((entry) => entry.value === "SGD");
    expect(sgd?.label.startsWith("SGD - ")).toBe(true);
  });

  it("value is the code", () => {
    expect(buildCurrencyList().every((entry) => /^[A-Z]{3}$/.test(entry.value))).toBe(true);
  });

  it("fallback list when Intl lacks supportedValuesOf", () => {
    const original = Intl.supportedValuesOf;
    Object.defineProperty(Intl, "supportedValuesOf", { value: undefined, configurable: true, writable: true });
    try {
      expect(buildCurrencyList().map((entry) => entry.value)).toContain("SGD");
      expect(buildCurrencyList().length).toBe(9);
    } finally {
      Object.defineProperty(Intl, "supportedValuesOf", { value: original, configurable: true, writable: true });
    }
  });
});
