import { describe, expect, it } from "vitest";
import { titleChanged } from "./title-changed";

describe("titleChanged", () => {
  it("is false for the same name, with or without spaces at the ends", () => {
    expect(titleChanged("Notice of AGM", "Notice of AGM")).toBe(false);
    expect(titleChanged("Notice of AGM", "  Notice of AGM ")).toBe(false);
  });
  it("is false for a blank name", () => {
    expect(titleChanged("Notice of AGM", "   ")).toBe(false);
  });
  it("is true for a different name", () => {
    expect(titleChanged("Notice of AGM", "Notice of EGM")).toBe(true);
  });
});
