import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// The shared breakpoints, copied exactly from tablet-layout.test.ts (every copy in the sheets must match them).
const PHONE = "(max-width:767.98px),(max-width:900px) and (max-height:560px)";
const WIDE = "(min-width:768px) and (min-height:561px),(min-width:901px)";

// The text inside one @media block: from its opening brace to the matching closing brace. Empty when the block is absent.
function mediaBody(source: string, query: string): string {
  const head = `@media ${query}{`;
  const start = source.indexOf(head);
  if (start < 0) return "";
  let depth = 0;
  for (let i = start + head.length - 1; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}") {
      depth--;
      if (depth === 0) return source.slice(start + head.length, i);
    }
  }
  return "";
}

// The tokens line that defines one custom property.
const tokenLine = (source: string, name: string) => source.split("\n").find((line) => line.includes(`--${name}:`)) ?? "";

describe("table row colours and column grips", () => {
  it("defines the stripe and hover tints as tokens mixed from the ink and card colours, with no hex", () => {
    const tokens = css("tokens.css");
    for (const name of ["stripe", "rowHover"]) {
      const line = tokenLine(tokens, name);
      expect(line, name).toContain("color-mix(");
      expect(line, name).toContain("var(--ink)");
      expect(line, name).toContain("var(--card)");
      expect(line, name).not.toContain("#");
    }
  });

  it("stripes even body rows from the WIDE block, and a ticked row comes after the stripe there", () => {
    const wide = mediaBody(css("data.css"), WIDE);
    const stripe = wide.indexOf("--row-bg:var(--stripe)");
    const selected = wide.indexOf(":has(input[type=checkbox]:checked)");
    expect(stripe).toBeGreaterThan(-1);
    expect(selected).toBeGreaterThan(stripe);
    expect(wide.slice(selected, selected + 200)).toContain("var(--chosenBg)");
    expect(wide).toMatch(/tbody tr:nth-child\(even\)[^}]*--row-bg:var\(--stripe\)/);
  });

  it("never stripes the head or the foot, and hovers only rows that are clickable, at every width", () => {
    const data = css("data.css");
    const wide = mediaBody(data, WIDE);
    expect(wide.slice(0, wide.indexOf("--row-bg:var(--stripe)"))).not.toMatch(/tfoot|thead/);
    // The hover tint is outside the WIDE block, so a clickable row also reacts on a narrow window.
    expect(data.replace(wide, "")).toMatch(/\.t tr\.click:hover\{--row-bg:var\(--rowHover\)\}/);
    expect(data).not.toMatch(/\.t tr:hover[^}]*--row-bg/);
  });

  it("keeps a header cell's text clear of its column grip, on wide screens and on touch screens", () => {
    const wide = mediaBody(css("data.css"), WIDE);
    const grip = Number(/\.col-grip\{[^}]*width:(\d+)px/.exec(css("data.css"))![1]);
    const pad = Number(/th:has\(>\.col-grip\)\{padding-right:(\d+)px!important/.exec(wide)![1]);
    expect(pad).toBeGreaterThanOrEqual(grip);
    const touch = css("touch.css");
    const touchGrip = Number(/\.col-grip\{[^}]*width:(\d+)px/.exec(touch)![1]);
    expect(Number(/th:has\(>\.col-grip\)\{padding-right:(\d+)px!important/.exec(touch)![1])).toBeGreaterThanOrEqual(touchGrip);
    // Only on wide screens: on a phone the sort chips have no padding and the grip is hidden.
    expect(touch).toMatch(/@media \(pointer: coarse\) and \(min-width:768px\) and \(min-height:561px\),\(pointer: coarse\) and \(min-width:901px\)\{\.t thead th:has\(>\.col-grip\)\{padding-right:20px!important\}\}/);
  });

  it("paints table cells from the row colour", () => {
    expect(css("data.css")).toMatch(/\.t td[^{]*\{[^}]*background:var\(--row-bg\)/);
  });

  it("keeps the sticky action cell solid, using the row colour over the card colour", () => {
    const data = css("data.css");
    expect(data).toContain("background:var(--row-bg,var(--card))");
    expect(data).not.toMatch(/position:sticky;right:0;z-index:2;background:var\(--card\)/);
  });

  it("no longer uses the hard-coded hover colour on a clickable row", () => {
    expect(css("data.css")).not.toMatch(/\.t tr\.click:hover td\{background:light-dark\(#FAFAFB/);
  });

  it("hides the column grip on phone cards, and gives it a 44px touch target", () => {
    expect(mediaBody(css("data.css"), PHONE)).toMatch(/\.col-grip\{[^}]*display:none/);
    const data = css("data.css");
    expect(data).toMatch(/\.col-grip\{[^}]*cursor:col-resize/);
    expect(data).toMatch(/\.col-grip\{[^}]*touch-action:none/);
    expect(css("touch.css")).toMatch(/\.col-grip[^}]*min-height:44px/);
  });

  it("stripes the comparison and the answer tables too", () => {
    expect(css("contacts.css")).toMatch(/\.merge-compare[^{]*nth-child\(even\)[^{]*\{[^}]*var\(--stripe\)/);
    expect(css("score.css")).toMatch(/\.md-table[^{]*nth-child\(even\)[^{]*\{[^}]*var\(--stripe\)/);
  });
});

describe("e-signing list controls", () => {
  it("draws Documents as a borderless, flat button with a hover state and no shadow", () => {
    const esigning = css("esigning.css");
    const rules = [...esigning.matchAll(/\.esg-docs\{([^}]*)\}/g)].map((match) => match[1]!);
    expect(rules.join(";")).toContain("border:0");
    expect(rules.join(";")).toContain("border-radius:8px");
    expect(rules.join(";")).not.toContain("box-shadow");
    expect(esigning).toMatch(/\.esg-docs:hover\{[^}]*var\(--soft\)/);
  });

  it("rounds the action buttons to 8px, not a pill", () => {
    const esigning = css("esigning.css");
    expect(esigning).toMatch(/\.btn\.esg-act\{[^}]*border-radius:8px/);
    expect(esigning).not.toMatch(/esg-act[^{]*\{[^}]*999px/);
  });

  it("no longer draws a progress bar in the signatures column", () => {
    expect(css("esigning.css")).not.toContain(".esg-sig .bar");
  });

  it("has the company search pair layout", () => {
    expect(css("esigning.css")).toContain(".esg-search-pair");
  });

  it("gives the documents button a 44px touch target", () => {
    expect(css("touch.css").split("\n").slice(0, 12).join("\n")).toContain(".esg-docs");
  });
});
