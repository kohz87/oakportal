import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "esigning-fields.css"), "utf8");

describe("step 3 column order on tablets", () => {
  // layout.css has ".side-col>.card:last-child{flex:1}" (three classes). A weaker selector leaves the last card with no width of
  // its own, beside the page, and the step scrolls sideways on narrower screens.
  it("gives every side card a full line with a selector that outranks the side column's last-card rule", () => {
    const rule = css.match(/([^{}]*\.wiz-side > [^{}]*)\{([^}]*flex: 1 1 100%[^}]*)\}/);
    expect(rule).not.toBeNull();
    expect(rule![1]!.match(/\.[a-z][\w-]*/g)!.length).toBeGreaterThan(3);
  });
});

describe("step 3 page area", () => {
  it("is as tall as a taller right column, so no band shows under it", () => {
    expect(css).toMatch(/\n\.card\.esg-doc-body \{[^}]*\n  flex: 1;/);
  });
});
