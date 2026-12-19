import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SectionLabel } from "./SectionLabel";

const controls = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8");

describe("SectionLabel", () => {
  it("renders an h3 with the sec-label class and the text in source case", () => {
    const html = renderToStaticMarkup(<SectionLabel id="email">Email delivery</SectionLabel>);
    expect(html).toBe('<h3 class="sec-label" id="email">Email delivery</h3>');
  });

  it("is styled uppercase and muted, with no hex colour", () => {
    const rule = controls.match(/\.sec-label\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toContain("text-transform:uppercase");
    expect(rule).toContain("var(--muted)");
    expect(rule).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
