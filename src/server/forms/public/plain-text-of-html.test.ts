import { describe, expect, it } from "vitest";
import { plainTextOfHtml } from "./plain-text-of-html";

describe("plainTextOfHtml", () => {
  it("removes every tag", () => {
    expect(plainTextOfHtml("<h2>Fees <strong>due</strong></h2>")).toBe("Fees due");
  });

  it("decodes an entity once, so an escaped entity stays as text", () => {
    expect(plainTextOfHtml("Tom &amp; Jerry")).toBe("Tom & Jerry");
    expect(plainTextOfHtml("&amp;lt;")).toBe("&lt;");
  });

  it("drops script and style contents", () => {
    expect(plainTextOfHtml("Hi<script>alert(1)</script> there<style>p{}</style>")).toBe("Hi there");
  });

  it("turns line breaks and paragraph ends into a space", () => {
    expect(plainTextOfHtml("one<br>two</p>three")).toBe("one two three");
  });

  it("collapses whitespace and trims", () => {
    expect(plainTextOfHtml("   a \n\n  b   ")).toBe("a b");
  });
});
