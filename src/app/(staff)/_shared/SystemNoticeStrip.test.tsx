import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SystemNoticeStrip } from "./SystemNoticeStrip";

vi.mock("./dismiss-notice", () => ({ dismissNotice: vi.fn() }));

const css = readFileSync(new URL("../../../styles/home.css", import.meta.url), "utf8");

describe("SystemNoticeStrip", () => {
  it("puts the text and the Hide for now button in one row", () => {
    const notices = [{ id: "mail", title: "Email is switched off", text: "Links stay on the server." }] as never;
    const html = renderToStaticMarkup(<SystemNoticeStrip workspaceId="w1" notices={notices} />);
    const start = html.indexOf('class="home-score-head"');
    expect(start).toBeGreaterThan(-1);
    const row = html.slice(start, html.indexOf("</section>", start));
    expect(row).toMatch(/<div class="flex-fill">/);
    expect(row).toContain("Hide for now");
  });

  it("gives a row with a button room for the text beside it", () => {
    expect(css).toMatch(/\.home-score-head:has\(\s*>\s*\.btn\s*\)\s*\{[^}]*flex-basis:\s*380px/);
  });

  it("wraps the button under the text on a narrow screen", () => {
    const media = /@media\s*\(max-width:\s*600px\)\s*\{([\s\S]*?)\}\s*\}/.exec(css)?.[1] ?? "";
    expect(media).toMatch(/\.home-score-head:has\(\s*>\s*\.btn\s*\)\s*\{[^}]*flex-wrap:\s*wrap/);
    expect(media).toMatch(/\.home-score-head>\.btn\s*\{[^}]*margin-left:\s*42px/);
  });
});
