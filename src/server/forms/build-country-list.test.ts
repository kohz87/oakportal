import { describe, expect, it } from "vitest";
import { buildCountryList } from "./build-country-list";

describe("buildCountryList", () => {
  const list = buildCountryList();

  it("contains Singapore and Malaysia", () => {
    const labels = list.map((entry) => entry.label);
    expect(labels).toContain("Singapore");
    expect(labels).toContain("Malaysia");
  });

  it("sorted", () => {
    const labels = list.map((entry) => entry.label);
    expect([...labels].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))).toEqual(labels);
  });

  it("no duplicates", () => {
    const labels = list.map((entry) => entry.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("value equals label", () => {
    expect(list.every((entry) => entry.value === entry.label)).toBe(true);
  });
});
