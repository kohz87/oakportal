import { describe, expect, it } from "vitest";
import { shortFilingName } from "./short-filing-name";

describe("shortFilingName", () => {
  it("drops the bracketed detail", () => {
    expect(shortFilingName("Corporate income tax return (Form C / C-S / C-S Lite)")).toBe("Corporate income tax return");
  });
  it("keeps a name that has none, or that is only a bracket", () => {
    expect(shortFilingName("Annual return")).toBe("Annual return");
    expect(shortFilingName("(AR)")).toBe("(AR)");
  });
});
