import { describe, expect, it } from "vitest";
import { lostResolutions, type GivenTo } from "./lost-resolutions";

const one = (templateId: string, more: Partial<GivenTo> = {}): GivenTo => ({ templateId, category: "LETTER", sections: [], takes: false, own: false, values: {}, ...more });
const TEXT = { "resolution.items": "## A\nB" };

describe("lostResolutions", () => {
  it("names nobody while nothing is given", () => {
    expect(lostResolutions([one("a", { category: "RESOLUTION" }), one("b", { takes: true })], { "resolution.items": " " })).toEqual([]);
  });
  it("names whoever was given its own list or text, an empty list too, and has no place", () => {
    expect(lostResolutions([one("a", { own: true }), one("b", { own: true, takes: true }), one("c", { values: TEXT })], {})).toEqual(["a", "c"]);
  });
  it("shared text is lost where nobody takes it, and in one that prints resolutions of its own", () => {
    expect(lostResolutions([one("a"), one("b")], TEXT)).toEqual(["a", "b"]);
    const turned = one("c", { sections: [{ attrs: { id: "resolution_x" } }] });
    expect(lostResolutions([one("a"), one("b", { takes: true }), turned], TEXT)).toEqual(["c"]);
    expect(lostResolutions([{ ...turned, values: { "resolution.items": "" } }, one("b", { takes: true })], TEXT)).toEqual([]);
  });
});
