import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PriorityCue } from "./PriorityCue";
import { PriorityNav } from "./PriorityNav";

const none = { current: null };

describe("PriorityCue", () => {
  it("is a real button with a plain name for each side", () => {
    const left = renderToStaticMarkup(<PriorityCue box={none} side="left" />);
    const right = renderToStaticMarkup(<PriorityCue box={none} side="right" />);
    expect(left).toMatch(/<button type="button"[^>]*aria-label="Earlier tabs"/);
    expect(right).toMatch(/<button type="button"[^>]*aria-label="More tabs"/);
  });
  it("sits at both ends of every tab strip, and the stylesheet shows it only while that side hides tabs", () => {
    const html = renderToStaticMarkup(<PriorityNav className="tabs" role="tablist" aria-label="Sections" items={[{ key: "a", active: true, render: () => <button>A</button> }]} />);
    expect(html.indexOf("Earlier tabs")).toBeGreaterThan(-1);
    expect(html.indexOf("Earlier tabs")).toBeLessThan(html.indexOf(">A<"));
    expect(html.indexOf("More tabs")).toBeGreaterThan(html.indexOf(">A<"));
    const css = readFileSync(join(process.cwd(), "src/styles/nav.css"), "utf8");
    expect(css).toContain(".pn-cue{display:none}");
    expect(css).toContain(".pn[data-more-r]>.pn-cue-r");
  });
});
