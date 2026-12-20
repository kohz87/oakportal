import { describe, expect, it } from "vitest";
import { INFO_TINTS } from "@/lib/forms/info-tints";
import { tintOfColour } from "@/lib/forms/tint-of-colour";

describe("INFO_TINTS", () => {
  it.each(INFO_TINTS.map((tint) => [tint.id, tint.hex]))("maps the hex of %s back to %s", (id, hex) => {
    expect(tintOfColour(hex)).toBe(id);
  });

  it("has one entry per tint id", () => {
    const ids = INFO_TINTS.map((tint) => tint.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(["amber", "blue", "green", "grey", "red", "violet"]);
  });

  it("reads a near-white colour as grey, not as no colour (base tintOfColour)", () => {
    // Deviation from NEWFILES D2: base's tintOfColour returns "grey" for #fefefe, not null.
    expect(tintOfColour("#fefefe")).toBe("grey");
  });

  it.each([undefined, null, "", "garbage", "#12", "#gggggg"])("reads %j as no colour", (value) => {
    expect(tintOfColour(value)).toBeNull();
  });
});
