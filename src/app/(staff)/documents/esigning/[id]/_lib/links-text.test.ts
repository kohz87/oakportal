import { describe, expect, it } from "vitest";
import { linksText } from "./links-text";

describe("linksText", () => {
  it("gives one name and link per line", () => {
    const text = linksText([
      { name: "Ada", url: "https://sign.example/s/aaa" },
      { name: "Ben", url: "https://sign.example/s/bbb" },
    ]);
    expect(text).toBe("Ada: https://sign.example/s/aaa\nBen: https://sign.example/s/bbb");
  });

  it("is empty for no links", () => {
    expect(linksText([])).toBe("");
  });
});
