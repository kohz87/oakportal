import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { WizardNav } from "./WizardNav";
import { WizardStop } from "./WizardStop";

const LONG = "ZZ UX TEST Harbour Kite Pte. Ltd. has no agreement yet. ".repeat(6).trim();
const nav = (blocks: boolean) => renderToStaticMarkup(<WizardNav reason={null} info="ZZ info" note={null} stop={{ said: <WizardStop text={LONG} short="ZZ Kite: no agreement yet" more={2} onGo={vi.fn()} />, blocks }} primary={{ label: "Generate", shortLabel: "Generate", onClick: vi.fn() }} />);

it("what keeps the documents from being made stands whole in the bar, with a link to its place, and Generate is described by it", () => {
  const html = nav(true);
  // The sentence is the link, and says it once.
  expect(html).toContain('<button type="button" class="live-link"><span class="gen-long">' + LONG.slice(0, -1) + '</span><span class="gen-short">ZZ Kite: no agreement yet</span></button> and 2 more</div>');
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*<span class="floatbar-long">Generate/);
  const id = /aria-describedby="([^"]+)"/.exec(html)![1]!;
  expect(html.slice(html.indexOf('id="' + id.split(" ")[0]))).toContain(LONG.slice(0, -1));
});

it("an answer to the last press does not take the button away: the next press may do", () => {
  expect(nav(false)).not.toContain('disabled=""');
});

it("no style cuts a line of this bar, and what is scrolled into view stops above it", () => {
  const css = (name: string) => readFileSync(join(process.cwd(), "src/styles", name), "utf8");
  expect(css("floating-bar.css")).toContain(".gen-nav .floatbar-hint { display: block;");
  expect(css("floating-bar.css")).not.toMatch(/\.floatbar-notice \{[^}]*(clamp|hidden|nowrap)/);
  expect(css("nav.css")).toContain("scroll-padding-bottom:calc(var(--foot-h,0px) + 12px)");
});
