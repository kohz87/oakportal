import { describe, expect, it } from "vitest";
import { rankPaletteMatches } from "./rank-palette-matches";

describe("rankPaletteMatches", () => {
  it("puts label matches first and keeps order inside each group", () => {
    const rows = ["Cedar Point", "E2E 1", "Kopi Lane Holdings", "E2E 2", "Kopitiam Co"];
    expect(rankPaletteMatches(rows, (r) => r, "kopi")).toEqual(["Kopi Lane Holdings", "Kopitiam Co", "Cedar Point", "E2E 1", "E2E 2"]);
  });
  it("leaves an empty query in order", () => {
    expect(rankPaletteMatches(["b", "a"], (r) => r, " ")).toEqual(["b", "a"]);
  });
});
