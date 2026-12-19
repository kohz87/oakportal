import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("esigning.css", () => {
  it("no longer styles the two classes the wizard stopped using", () => {
    const css = readFileSync("src/styles/esigning.css", "utf8");
    expect(css).not.toContain(".esg-send-big");
    expect(css).not.toContain(".esg-between");
  });

  it("no longer styles the wizard's empty placeholder column", () => {
    expect(readFileSync("src/styles/esigning-wizard.css", "utf8")).not.toContain(".wiz-gap");
  });
});
