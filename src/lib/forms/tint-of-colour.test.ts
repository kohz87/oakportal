import { describe, expect, it } from "vitest";
import { tintOfColour } from "@/lib/forms/tint-of-colour";

describe("tintOfColour", () => {
  it.each([
    ["#f1f5f9", "grey"],
    ["#ffffff", "grey"],
    ["#000", "grey"],
    ["#e0f2fe", "blue"],
    ["#1F3A5F", "blue"],
    ["#fee2e2", "red"],
    ["#ff0000", "red"],
    ["#fef3c7", "amber"],
    ["#ffa500", "amber"],
    ["#dcfce7", "green"],
    ["#00aa00", "green"],
    ["#ede9fe", "violet"],
    ["#8000ff", "violet"],
    ["#f0c", "violet"],
  ])("maps %s to %s", (colour, tint) => {
    expect(tintOfColour(colour)).toBe(tint);
  });

  it.each([null, undefined, 5, "red", "#12", "#abcd", "", {}])("reads %j as no colour", (value) => {
    expect(tintOfColour(value)).toBeNull();
  });

  it("maps every hue to one of the six tints", () => {
    const tints = new Set<string | null>();
    for (let hue = 0; hue < 360; hue += 10) {
      const c = (n: number) => Math.round(255 * (0.5 + 0.4 * Math.cos(((hue - n) * Math.PI) / 180))).toString(16).padStart(2, "0");
      tints.add(tintOfColour(`#${c(0)}${c(120)}${c(240)}`));
    }
    expect([...tints].sort()).toEqual(["amber", "blue", "green", "grey", "red", "violet"].filter((t) => tints.has(t)));
    expect(tints.has(null)).toBe(false);
  });
});
