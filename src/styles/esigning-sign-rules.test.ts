import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "esigning-sign.css"), "utf8");

// Every field box is a size container (the typed preview needs that), so an unnamed container rule would measure the box.
describe("signing page rules", () => {
  it("narrows box labels only inside the staff phone preview", () => {
    expect(css).toContain(".pv-phone{container:pv-phone/inline-size;");
    expect(css).toContain("@container pv-phone (max-width: 560px) { .sgn-box-label");
    expect(css).not.toContain("@container (");
  });
  it("keeps Back to answer out of sight and out of the tab order until its box is the target", () => {
    expect(css).toMatch(/\.sgn-back \{[^}]*visibility: hidden;/);
    expect(css).toContain(".sgn-box:target .sgn-back { visibility: visible;");
  });
});
