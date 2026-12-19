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

describe("step 3 document tabs", () => {
  const radius = (selector: string) => css.match(new RegExp("(?:^|\\n)" + selector + " \\{[^}]*border-radius: ([^;]+);"))?.[1];

  it("rounds the card's top corners like the tabs, so no tab pokes past a corner", () => {
    expect(radius("\\.esg-doc-tab")).toBe("10px 10px 0 0");
    expect(radius("\\.esg-doc-tabs")).toBe("10px 10px 0 0");
    expect(radius("\\.esg-doc-panel")).toMatch(/^10px 10px /);
    expect(css).not.toMatch(/\.esg-doc-tab:first-child/);
  });

  it("lets clicks through the tooltip to the tab or page under it", () => {
    expect(css).toMatch(/\n\.esg-doc-tab-tip \{[^}]*pointer-events: none;/);
  });

  it("fills the card with the page area, so no band shows under it beside a taller right column", () => {
    expect(css).toMatch(/\n\.esg-doc-body \{[^}]*\n  flex: 1;/);
  });

  it("shows the warning's reason on the selected tab where there is no hover", () => {
    const touch = css.slice(css.indexOf("@media (hover: none)"));
    expect(touch).toMatch(/\.esg-doc-tab\.on \.esg-doc-tab-tip \{[^}]*display: block;[^}]*position: static;/);
  });

  it("keeps the number of an equal name next to the name on touch screens, not at the far edge", () => {
    const touch = css.slice(css.indexOf("@media (hover: none)"));
    expect(touch.match(/\.esg-doc-tab\.on \.esg-doc-tab-label \{([^}]*)\}/)![1]).toContain("flex: 0 1 auto");
    expect(css).not.toMatch(/\.esg-doc-tab-num \{[^}]*margin-left/);
  });

  it("keeps a tab's name on one line, cut with an ellipsis, beside a warning icon that never shrinks", () => {
    const label = css.match(/\n\.esg-doc-tab-label \{([^}]*)\}/)![1]!;
    expect(label).toContain("white-space: nowrap");
    expect(label).toContain("text-overflow: ellipsis");
    expect(label).toContain("overflow: hidden");
    expect(label).toContain("min-width: 0");
    expect(label).not.toContain("line-clamp");
    expect(label).not.toContain("overflow-wrap");
    expect(css.match(/\n\.esg-doc-tab-num \{([^}]*)\}/)![1]).toContain("flex: none");
    expect(css.match(/\n\.esg-doc-tab-warn \{([^}]*)\}/)![1]).toContain("flex: none");
    expect(css.match(/\n\.esg-doc-tab \{([^}]*)\}/)![1]).toContain("align-items: center");
  });
});
