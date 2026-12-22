import { describe, expect, it } from "vitest";
import { linkToasts } from "./link-toasts";

describe("linkToasts", () => {
  it("names what was linked or removed", () => {
    expect(linkToasts("company", "c1", false)).toEqual(["Company linked"]);
    expect(linkToasts("contact", "k1", false)).toEqual(["Contact linked"]);
    expect(linkToasts("company", null, false)).toEqual(["Link removed"]);
  });

  it("says when the intake item was not linked", () => {
    expect(linkToasts("company", "c1", true)).toEqual(["Company linked", "The intake item was not linked. Link it in Intake."]);
  });
});
