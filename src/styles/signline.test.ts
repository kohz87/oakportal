import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "documents.css"), "utf8");

// The signature line on a phone: the line grows to fit a long script name, and a name that is still too wide is cut short, not wrapped over the title.
describe("the signature line", () => {
  it("grows in height instead of having a fixed height", () => {
    const line = css.match(/\n\.signline\{([^}]*)\}/)?.[1] ?? "";
    expect(line).toContain("min-height:40px");
    expect(line).not.toMatch(/(^|;)height:/);
  });

  it("keeps a long name on one line and cuts it short", () => {
    const name = css.match(/\n\.signline \.sig\{([^}]*)\}/)?.[1] ?? "";
    expect(name).toContain("min-width:0");
    expect(name).toContain("white-space:nowrap");
    expect(name).toContain("overflow:hidden");
    expect(name).toContain("text-overflow:ellipsis");
  });
});
