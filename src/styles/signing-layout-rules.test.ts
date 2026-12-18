import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The signing page's layout rules, read from its stylesheets. Whitespace is dropped before comparing, so the formatting of the
// CSS does not matter. A selector's declarations are every block that has exactly that selector.
const sheets = ["esigning-sign.css", "esigning-viewer.css", "touch.css"].map((name) => readFileSync(join(__dirname, name), "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");

describe("signing page layout rules", () => {
  function declarations(selector: string): string {
    const blocks = [...sheets.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    return blocks
      .filter((match) => match[1]!.replace(/\s+/g, " ").trim() === selector)
      .map((match) => match[2]!.replace(/\s+/g, ""))
      .join(";");
  }

  it("keeps the ... menu inside the screen width and its items from forcing it wider", () => {
    expect(declarations(".sgn-head .colsel .pop")).toContain("width:min(320px,calc(100vw-32px))");
    expect(declarations(".sgn-head .colsel .pop .sgn-menu-item")).toContain("min-width:0");
  });

  it("cuts a long document name to one line with an ellipsis in the picker and its list", () => {
    const name = declarations(".sgn-picker-name");
    expect(name).toContain("text-overflow:ellipsis");
    expect(name).toContain("white-space:nowrap");
    expect(declarations(".sgn-picker .pop")).toMatch(/width:[^;]*100vw/);
  });

  it("gives the current signature panel room around its picture", () => {
    const current = declarations(".sgn-current");
    expect(current).toContain("padding:12px");
    expect(current).toContain("gap:8px");
  });

  it("lets the caption's bubble take clicks while the caption itself does not", () => {
    expect(declarations(".sgn-caption .sgn-caption-bubble")).toContain("pointer-events:auto");
    expect(declarations(".sgn-caption")).toContain("pointer-events:none");
  });

  it("gives the bubble a hover state in paper colours", () => {
    expect(declarations(".sgn-caption button.sgn-caption-bubble:hover")).toContain("background:var(--paper-optional-bg)");
  });

  it("lifts the sheet holding the current field above its neighbours", () => {
    expect(declarations(".sgn-page[data-current]")).toContain("z-index:1");
  });

  it("gives the bubble a touch target of 44px or more", () => {
    expect(declarations(".sgn-caption .sgn-caption-bubble")).toContain("min-height:58px");
  });

  it("lets a long statement or problem widen the caption while the bubble keeps its width", () => {
    const caption = declarations(".sgn-caption");
    expect(caption).toContain("width:max-content");
    expect(caption).toContain("min-width:min(140px,100%)");
    expect(caption).toContain("max-width:min(240px,100%)");
    expect(declarations(".sgn-caption .sgn-caption-bubble")).toContain("width:140px");
  });

  it("keeps a left-side bubble against its box when the caption is wider than it", () => {
    expect(declarations(".sgn-caption[data-side=left]")).toContain("align-items:flex-end");
  });

  it("gives the document picker the inner cards' corners rather than a pill", () => {
    expect(declarations(".sgn-picker>.btn")).toContain("border-radius:14px");
  });

  it("tints a signed box under the pointer, as it is pressed to change it", () => {
    expect(declarations(".sgn-box[data-state=filled]:is([data-type=SIGNATURE],[data-type=INITIALS]):hover")).toContain("background:var(--paper-optional-bg)");
  });

  it("keeps the header's progress, action and menu on one row at 360px", () => {
    // Once for the narrow screen and once for the staff preview's phone frame.
    expect(declarations(".sgn-progress").match(/flex:1190px/g)).toHaveLength(2);
    expect(declarations(".sgn-head > .btn.p").match(/flex:11120px;min-width:max-content/g)).toHaveLength(2);
  });

  it("lays the signature dialog's buttons out as an even grid on a phone", () => {
    expect(declarations(".sgn-acts > .btn")).toContain("flex:11130px");
    // "Remove my signature" is wider than half the dialog.
    expect(declarations(".sgn-acts > .btn")).toContain("white-space:normal");
    expect(declarations(".sgn-acts > .btn")).toContain("align-self:stretch");
  });
});
