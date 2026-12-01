import { describe, expect, it } from "vitest";
import { markdownToPlainText } from "./markdown-to-plain-text";

describe("markdownToPlainText", () => {
  it("drops emphasis, headings and code marks", () => {
    expect(markdownToPlainText("## Summary\n\n**Total** is *high* and `x`")).toBe("Summary\n\nTotal is high and x");
  });
  it("turns tables into bar-separated lines without the divider row", () => {
    expect(markdownToPlainText("| Company | Fee |\n|---|---|\n| A \\| B | S$1.00 |")).toBe("Company | Fee\nA | B | S$1.00");
  });
  it("keeps list items as dashes and links with their address", () => {
    expect(markdownToPlainText("* one\n- two\n[site](https://example.test)")).toBe("- one\n- two\nsite (https://example.test)");
  });
});
