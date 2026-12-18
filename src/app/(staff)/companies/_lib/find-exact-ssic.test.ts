import { describe, expect, it } from "vitest";
import { findExactSsic } from "./find-exact-ssic";

const HIT = { code: "62011", description: "ZZ UX TEST Software development" };

describe("findExactSsic", () => {
  it("returns the option with exactly that code, not a near match", async () => {
    expect(await findExactSsic("62011", async () => [{ code: "620110", description: "x" }, HIT])).toEqual(HIT);
  });

  it("returns null when the list has no such code", async () => {
    expect(await findExactSsic("12345", async () => [HIT])).toBeNull();
  });

  it("returns null when the search fails, so the typed code is kept", async () => {
    expect(await findExactSsic("62011", async () => { throw new Error("down"); })).toBeNull();
  });
});
