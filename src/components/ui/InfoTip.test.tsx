import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InfoTip } from "./InfoTip";

const render = () =>
  renderToStaticMarkup(
    <InfoTip label="About ZZ UX TEST things">ZZ UX TEST explanation</InfoTip>,
  );

describe("InfoTip", () => {
  it("names the button and links the tooltip", () => {
    const html = render();
    expect(html).toContain('aria-label="About ZZ UX TEST things"');
    expect(html).toContain('role="tooltip"');
    const describedBy = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`<span role="tooltip" id="${describedBy}"`);
    expect(html).toContain("ZZ UX TEST explanation");
  });

  it("uses a given id for the tip text, so a field can list it in its aria-describedby", () => {
    const html = renderToStaticMarkup(<InfoTip label="About it" id="pf-name-help">Words</InfoTip>);
    expect(html).toContain('<span role="tooltip" id="pf-name-help"');
    expect(html).toContain('aria-describedby="pf-name-help"');
  });

  it("is hidden until used", () => {
    const html = render();
    expect(html).not.toMatch(/class="[^"]*\bopen\b/);
    expect(html).toContain('aria-expanded="false"');
  });

  it("renders the info icon", () => {
    const html = render();
    expect(html).toContain("<svg");
    expect(html).toContain('<path d="M12 11v5M12 8h.01"></path>');
  });

  it("has a style that hides the tip after Escape even while the button has focus", () => {
    const css = readFileSync("src/styles/controls.css", "utf8");
    expect(css).toContain(".info-tip.dismissed>.info-tip-pop{display:none}");
    // It comes after the rules that show the tip on hover and focus, so it wins.
    expect(css.indexOf(".info-tip.dismissed>.info-tip-pop")).toBeGreaterThan(css.indexOf(".info-tip-btn:focus-visible~.info-tip-pop"));
  });
  it("keeps its 28px button and full-size icon even inside a .btn.sm", () => {
    const css = readFileSync("src/styles/controls.css", "utf8");
    // .btn.sm (padding 0 13px, height 32px) comes later in the file; a weaker selector let it squeeze the icon to 2px.
    expect(css).toContain(".info-tip>.btn.info-tip-btn{padding:0;width:28px;min-width:0;height:28px}");
    expect(css).toContain(".info-tip-btn>svg{flex:none}");
  });
});
