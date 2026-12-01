import { describe, expect, it } from "vitest";
import { pageTitle } from "./page-title";

describe("pageTitle", () => {
  it("never shows the builder's element name", () => {
    expect(pageTitle("Page break", 2, 3)).toBe("Page 2");
    expect(pageTitle("page break", 3, 3)).toBe("Page 3");
    expect(pageTitle(null, 1, 3)).toBe("Page 1");
  });
  it("keeps a real section title", () => {
    expect(pageTitle("Director details", 2, 3)).toBe("Director details");
  });
  it("says Answers for a one-page form", () => {
    expect(pageTitle(null, 1, 1)).toBe("Answers");
  });
});
