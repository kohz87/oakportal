import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// The narrow-width and zoom rules live in plain CSS, so these checks pin the rules the re-audit asked for.
describe("narrow widths and zoom", () => {
  it("turns a table that is narrower than its columns need into cards that can still be sorted", () => {
    expect(css("index.css")).toContain('@import "./table-cards.css"');
    const cards = css("table-cards.css");
    expect(cards).toContain(".t-scroll[data-cards] table.t thead tr:has(a.th-sort)::before{content:\"Sort by:\"");
    expect(cards).toContain(".t-scroll[data-cards] table.t thead th:has(a.th-sort){display:block}");
    expect(cards).toContain("position:relative;z-index:1");
    expect(cards).not.toContain("max-width:1180px");
    expect(css("data.css")).toContain('table.t thead tr:has(a.th-sort)::before{content:"Sort by:"');
  });
  it("lets an email wrap at the @ before it breaks inside a word", () => {
    expect(css("people.css")).toContain(".who .mut{overflow-wrap:break-word}");
  });
  it("pins the footer of dialogs whose buttons sit in .svc-actions (Waive, Defer, Invite...)", () => {
    expect(css("overlays.css")).toContain(".modal form:last-child>.svc-actions:last-child");
  });
  it("keeps the bottom bar's names on a short window and the top bar on one row", () => {
    const nav = css("nav.css");
    expect(nav).not.toContain(".dk>span:not(.bd){display:none}");
    expect(nav).toContain(".dk.on{flex:2 1 auto}");
    expect(nav).toContain("@media(max-width:600px),(max-width:1100px) and (max-height:600px){.top{gap:6px}");
  });
  it("keeps the bell panel title and Mark all as read on one line", () => {
    const nav = css("nav.css");
    expect(nav).toContain(".notif-head h3{margin:0;white-space:nowrap");
    expect(nav).toContain(".notif-head .mut{order:3;flex:1 1 100%");
  });
  it("starts every card value right under its label and gives the subject cell the whole row", () => {
    const data = css("data.css");
    expect(data).toContain("justify-content:flex-start;gap:0;padding:2px 6px");
    expect(data).toContain("table.t td:has(>.cell-stack),table.t td:has(.who){grid-column:1/-1}");
  });
  it("lets a company name in a no-wrap column wrap on phones instead of being cut", () => {
    const data = css("data.css");
    const phone = data.slice(data.indexOf("Narrow screens and high zoom"));
    expect(phone.slice(0, phone.indexOf("\n}"))).toContain("table.t td.w-nowrap .cell-clip{display:-webkit-box;white-space:normal;text-overflow:clip}");
  });
  it("gives the e-sign outline thumbnails room so the selected page outline is not clipped on phones", () => {
    const e = css("esigning.css");
    const rule = e.slice(e.indexOf(".vthumbs { flex-direction: row"));
    const line = rule.slice(0, rule.indexOf("\n"));
    expect(line).toContain("padding: 2px 2px 6px");
    expect(line).toContain("scroll-padding-inline: 2px");
    expect(line).not.toContain("padding-bottom");
  });
});
