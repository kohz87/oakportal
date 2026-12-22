import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Back on a centred page", () => {
  // The Not found page and the refusals centre their content; .back-link alone would push Back to the left edge.
  it("stands in the middle with the rest", () => {
    const css = readFileSync(path.join(__dirname, "layout.css"), "utf8");
    expect(css).toContain(".empty .back-link{align-self:center;margin-bottom:0}");
  });
});
