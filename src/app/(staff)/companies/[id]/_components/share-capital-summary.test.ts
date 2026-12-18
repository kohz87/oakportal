import { describe, expect, it } from "vitest";
import { shareCapitalSummary } from "./share-capital-summary";

const line = (shareClass: string, currency: string, numberOfShares: string, isTreasury = false) => ({
  id: "sc-" + shareClass + currency + numberOfShares,
  shareClass,
  currency,
  numberOfShares,
  isTreasury,
});

describe("shareCapitalSummary", () => {
  it("adds two lines of the same class and currency into one class", () => {
    expect(shareCapitalSummary([line("ORDINARY", "SGD", "600"), line("ORDINARY", "SGD", "400")])).toEqual({
      issuedShares: "1,000",
      classes: [{ key: "ORDINARY|SGD", text: "Ordinary · 1,000 shares · SGD" }],
    });
  });

  it("lists classes in the order first seen, singular for one share", () => {
    const result = shareCapitalSummary([line("ORDINARY", "SGD", "100"), line("PREFERENCE", "SGD", "1")]);
    expect(result.issuedShares).toBe("101");
    expect(result.classes.map((c) => c.text)).toEqual(["Ordinary · 100 shares · SGD", "Preference · 1 share · SGD"]);
  });

  it("keeps the same class in two currencies as two entries", () => {
    const result = shareCapitalSummary([line("ORDINARY", "SGD", "10"), line("ORDINARY", "USD", "20")]);
    expect(result.classes.map((c) => c.text)).toEqual(["Ordinary · 10 shares · SGD", "Ordinary · 20 shares · USD"]);
  });

  it("does not count a treasury line", () => {
    expect(shareCapitalSummary([line("ORDINARY", "SGD", "100"), line("ORDINARY", "SGD", "50", true)])).toEqual({
      issuedShares: "100",
      classes: [{ key: "ORDINARY|SGD", text: "Ordinary · 100 shares · SGD" }],
    });
  });

  it("keeps every digit of a count above 2^53", () => {
    expect(shareCapitalSummary([line("ORDINARY", "SGD", "9007199254740993")]).issuedShares).toBe("9,007,199,254,740,993");
  });

  it("has no shares and no classes with no lines", () => {
    expect(shareCapitalSummary([])).toEqual({ issuedShares: null, classes: [] });
  });
});
