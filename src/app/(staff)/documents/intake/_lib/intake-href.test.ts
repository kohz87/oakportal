import { describe, expect, it } from "vitest";
import { intakeHref } from "./intake-href";

describe("intakeHref", () => {
  it("drops the page and the item when the source changes", () => {
    expect(intakeHref("EMAIL")).toBe("/documents/intake?source=EMAIL");
    expect(intakeHref(null)).toBe("/documents/intake");
  });
  it("keeps the page an item is on, and leaves page 1 out", () => {
    expect(intakeHref("FORM", "p9", 3)).toBe("/documents/intake?source=FORM&item=p9&page=3");
    expect(intakeHref("FORM", "p9", 1)).toBe("/documents/intake?source=FORM&item=p9");
  });
});
