import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "esigning-sign.css"), "utf8");
const viewer = readFileSync(join(__dirname, "esigning-viewer.css"), "utf8");
const touch = readFileSync(join(__dirname, "touch.css"), "utf8");

// Every field box is a size container (the typed preview needs that), so an unnamed container rule would measure the box.
describe("signing page rules", () => {
  it("narrows box labels only inside the staff phone preview", () => {
    expect(css).toContain(".pv-phone{container:pv-phone/inline-size;");
    expect(css).toContain("@container pv-phone (max-width: 560px) { .sgn-box-label");
    expect(css).not.toContain("@container (");
  });
  it("leaves the field boxes clickable and unclipped", () => {
    expect(css).not.toMatch(/\.sgn-box[\s,{:[]/);
    expect(viewer).not.toContain("pointer-events:none;container-type");
    expect(viewer.match(/\.sgn-box\{[^}]*\}/)?.[0]).not.toContain("overflow:hidden");
    expect(viewer.match(/\.sgn-box\{[^}]*\}/)?.[0]).not.toContain("pointer-events");
  });
  it("draws the boxes in token colours only", () => {
    for (const rule of viewer.match(/\.sgn-box[^{]*\{[^}]*\}/g) ?? []) expect(rule).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
  it("lets the staff phone preview win over the wide signing page, and hides the page list there", () => {
    expect(css.indexOf(".phone-page.sgn-wide")).toBeGreaterThan(-1);
    expect(css.indexOf(".phone-page.sgn-wide")).toBeLessThan(css.indexOf(".pv-phone .phone-page{width:100%}"));
    expect(viewer).toMatch(/@container pv-phone \(max-width: 560px\)\{\s*\.sgn-rail\{display:none\}/);
  });

  // The first rule written for exactly this selector.
  const rule = (sheet: string, selector: string) => sheet.slice(sheet.indexOf("\n" + selector + "{") + 1).split("}")[0]!;

  it("keeps a failed page's Try again above the drawing, clickable, with the drawing gone", () => {
    expect(rule(viewer, ".sgn-page-status")).toContain("z-index:3");
    expect(rule(viewer, ".sgn-page-status button")).toContain("pointer-events:auto");
    // The strip itself must not: it would swallow the taps meant for boxes under it.
    expect(rule(viewer, ".sgn-page-status")).not.toContain("pointer-events");
    expect(rule(viewer, ".sgn-page canvas")).toContain("z-index:-2");
    expect(rule(viewer, ".sgn-page canvas[hidden]")).toContain("display:none");
  });

  it("puts every box's widened tap area behind all the boxes themselves", () => {
    expect(touch).toMatch(/\.sgn-box::after\{[^}]*z-index:-1/);
    expect(rule(viewer, ".sgn-page")).toContain("isolation:isolate");
    // Either of these on the button would make it its own stacking layer, and its tap area would cover its neighbours.
    for (const found of viewer.match(/\n\.sgn-box(\[[^\]]*\])*\{[^}]*\}/g) ?? []) expect(found).not.toMatch(/z-index|container-type/);
    expect(rule(viewer, ".sgn-box-in")).toContain("container-type:size");
  });

  it("stops a jumped-to page below the header", () => {
    expect(rule(viewer, ".sgn-page")).toContain("scroll-margin-top:calc(var(--sgn-top");
    expect(rule(viewer, ".sgn-bar")).toContain("position:sticky;top:var(--sgn-head-h");
  });

  it("uses paper colours for everything drawn on the white page, in both themes", () => {
    const onPaper = viewer.match(/\n\.sgn-(box|page|canvas|caption|other)[^{]*\{[^}]*\}/g) ?? [];
    expect(onPaper.length).toBeGreaterThan(10);
    for (const found of onPaper) expect(found).not.toMatch(/var\(--(red|muted|ink|amber)\)/);
  });

  it("centres a zoomed-out page", () => {
    expect(rule(viewer, ".sgn-page")).toContain("margin-inline:auto");
  });

  it("draws the current box and the keyboard's place differently", () => {
    expect(rule(viewer, ".sgn-box[aria-current=step]")).toContain("box-shadow");
    expect(rule(viewer, ".sgn-box:focus-visible")).toContain("outline:2px dashed var(--paper-ink)");
  });

  it("cuts a long title, and does not stretch the short buttons or the dialog buttons", () => {
    expect(css).toMatch(/\.sgn-head-title h1 \{[^}]*-webkit-line-clamp: 2;/);
    expect(css).toContain(".sgn-again { justify-content: center; }");
    expect(css).toContain(".sgn-form { display: flex; flex-direction: column;");
  });

  it("centres the words of a link button that fills a card, as Check the certificate does on a phone", () => {
    expect(css).toContain(".phone-page .card > a.btn { justify-content: center; }");
  });
});
