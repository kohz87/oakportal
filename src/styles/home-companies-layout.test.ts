import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// Plain-CSS rules behind the Home notice wrap, the hint weight, the wrapping company name and the overdue colour.
describe("home and company layout", () => {
  it("wraps and stacks the Home notice strip on narrow screens", () => {
    const home = css("home.css");
    expect(home).toContain(".home-notice-strip .home-score-head{flex-wrap:wrap}");
    expect(home).toContain(".home-notice-strip .home-score-head>.flex-fill{flex:1 1 200px}");
    expect(home).toContain("@media(max-width:1000px){.home-notice-strip .home-score-head{flex-basis:100%;align-items:flex-start}}");
  });
  it("sets field hints in regular weight", () => {
    expect(css("data.css")).toContain(".field .foot-note{font-weight:400}");
  });
  it("colours a late next deadline red, also inside a list row where .li .a span is muted", () => {
    expect(css("data.css")).toContain(".due-late,.li .a .due-late{color:var(--red)}");
  });
  it("lets the company name in the list wrap", () => {
    expect(css("companies.css")).toContain(".t td.tx .co-name{white-space:normal;overflow-wrap:anywhere}");
  });
  it("gives the notice strip the class the stylesheet targets", () => {
    expect(readFileSync(join(__dirname, "../app/(staff)/_shared/SystemNoticeStrip.tsx"), "utf8")).toContain("home-notice-strip");
  });
});
