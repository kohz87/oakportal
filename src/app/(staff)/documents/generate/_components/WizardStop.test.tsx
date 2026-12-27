import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { WizardNav } from "./WizardNav";
import { WizardStop } from "./WizardStop";

const LONG = "ZZ UX TEST Harbour Kite Pte. Ltd. has no agreement yet. ".repeat(6).trim();
const nav = (blocks: boolean) => renderToStaticMarkup(<WizardNav reason={null} info="ZZ info" note={null} stop={{ said: <WizardStop stop={{ text: LONG, short: "ZZ Kite: no agreement yet", more: 2, here: "Still to settle here: ZZ.", said: "ZZ words", isTold: false }} area={{ current: null }} onGo={vi.fn()} />, blocks }} primary={{ label: "Generate", shortLabel: "Generate", onClick: vi.fn() }} />);

it("what keeps the documents from being made stands whole in the bar, with a link to its place, while nobody knows whether the page says it, and Generate is described by it", () => {
  const html = nav(true);
  // The sentence is the link, and says it once.
  expect(html).toContain('<button type="button" class="live-link"><span class="gen-long">' + LONG.slice(0, -1) + '</span><span class="gen-short">ZZ Kite: no agreement yet</span></button><span class="gen-more"> and 2 more</span></div>');
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*<span class="floatbar-long">Generate/);
  const id = /aria-describedby="([^"]+)"/.exec(html)![1]!;
  expect(html.slice(html.indexOf('id="' + id.split(" ")[0]))).toContain(LONG.slice(0, -1));
});

it("an answer to the last press does not take the button away: the next press may do", () => {
  expect(nav(false)).not.toContain('disabled=""');
});

it("no style cuts a line of this bar but on a phone, where the page has the whole of it, and what is scrolled into view stops above it", () => {
  const css = (name: string) => readFileSync(join(process.cwd(), "src/styles", name), "utf8");
  expect(css("floating-bar.css")).toContain(".gen-nav .floatbar-hint { display: block;");
  expect(css("floating-bar.css")).not.toMatch(/\.floatbar-notice \{[^}]*(clamp|hidden|nowrap)/);
  expect(css("floating-bar.css").match(/\.gen-short(?:, \.floatbar-short)? \{ display: inline; \}\n {2}\.gen-line \{ display: block; \}/g)).toHaveLength(2);
  expect(css("nav.css")).toContain("scroll-padding-bottom:calc(var(--foot-h,0px) + 12px)");
});
