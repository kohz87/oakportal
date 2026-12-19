import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The public pages' frame, read from its stylesheets and layout. Comments are dropped. A declaration block is compared with its
// runs of whitespace made into one space and the spaces around : ; , ( ) { } removed, so "padding: 32px 16px" reads "padding:32px 16px".
const read = (name: string) => readFileSync(join(__dirname, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = read("tokens.css");
const auth = read("auth.css");
const sign = read("esigning-sign.css");
const viewer = read("esigning-viewer.css");
const layout = readFileSync(join(__dirname, "../app/(public)/layout.tsx"), "utf8");
const route = readFileSync(join(__dirname, "../app/(public)/s/[token]/page.tsx"), "utf8");
const sheets = [tokens, auth, sign, viewer];
const MEDIA = "@media (max-width: 560px)";

function squash(text: string): string {
  return text.replace(/\s+/g, " ").replace(/ ?([:;,(){}]) ?/g, "$1").trim();
}

// The joined declarations of every block whose selector is exactly `selector`.
function declarations(sheet: string, selector: string): string {
  return [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((match) => match[1]!.replace(/\s+/g, " ").trim() === selector)
    .map((match) => squash(match[2]!))
    .join(";");
}

// The at-rules and selectors of the blocks that are open where `index` falls in the sheet.
function openBlocks(sheet: string, index: number): string[] {
  const open: string[] = [];
  let text = "";
  for (const ch of sheet.slice(0, index)) {
    if (ch === "{") {
      open.push(text.replace(/\s+/g, " ").trim());
      text = "";
    } else if (ch === "}") {
      open.pop();
      text = "";
    } else if (ch === ";") {
      text = "";
    } else {
      text += ch;
    }
  }
  return open;
}

describe("public signing frame", () => {
  it("follows the device theme on public pages, whatever was stored", () => {
    expect(declarations(tokens, ":root[data-theme]:has(.pub-frame)")).toContain("color-scheme:light dark");
    expect(declarations(tokens, ":root")).toContain("color-scheme:light dark");
  });

  it("marks the public layout", () => {
    expect(layout).toMatch(/className="auth pub-frame"/);
    // Browsers' forced-dark modes leave a page alone that says it handles both themes.
    expect(layout).toMatch(/colorScheme:\s*"light dark"/);
  });

  it("keeps the staff choice outside public pages", () => {
    expect(declarations(tokens, ":root[data-theme=light]")).toContain("color-scheme:light");
    expect(declarations(tokens, ":root[data-theme=dark]")).toContain("color-scheme:dark");
    const frameSelectors = sheets.flatMap((sheet) => [...sheet.matchAll(/([^{}]+)\{/g)].map((match) => match[1]!.replace(/\s+/g, " ").trim()))
      .filter((selector) => selector.includes(":has(.pub-frame)"));
    expect(frameSelectors).toEqual([":root[data-theme]:has(.pub-frame)"]);
  });

  it("renders the signing screen straight into the frame, with no wrapper", () => {
    // The phone top spacing needs .phone-page.sgn-wide to be a direct child of the frame (see also SigningPageView.test.tsx).
    expect(route).toMatch(/return \(\s*<>\s*<SigningPageView\b/);
  });

  it("colours stay theme-aware", () => {
    // The first :root block holds the themed tokens; the second block holds the fixed colours and is left out.
    const start = tokens.indexOf(":root{");
    const themed = tokens.slice(start, tokens.indexOf("}", start));
    const values = [...themed.matchAll(/--[\w-]+:([^;]*)/g)].map((match) => match[1]!.trim());
    expect(values.length).toBeGreaterThan(0);
    const bare = values.filter((value) => /#[0-9a-f]{3,8}\b/i.test(value) && !value.includes("light-dark("));
    expect(bare).toEqual([]);
  });

  it("starts the signing header at the top on a phone", () => {
    const selector = ".auth:has(> .phone-page.sgn-wide)";
    expect(sign).toContain(MEDIA);
    expect(declarations(sign, selector)).toContain("padding-top:8px");
    expect(declarations(sign, selector)).toContain("justify-content:flex-start");
    const found: number[] = [];
    for (let at = sign.indexOf(selector); at >= 0; at = sign.indexOf(selector, at + 1)) found.push(at);
    expect(found.length).toBeGreaterThan(0);
    for (const at of found) expect(openBlocks(sign, at)).toContain(MEDIA);
    // The other public pages keep their padding.
    expect(declarations(auth, ".auth")).toContain("padding:32px 16px");
  });

  it("paints no band behind the sticky card", () => {
    const bar = declarations(viewer, ".sgn-bar");
    expect(bar).toContain("position:sticky");
    // No full-width band: the bar itself has no background, and passes taps through its empty part.
    expect(bar).not.toContain("background");
    expect(bar).toContain("pointer-events:none");
    expect(declarations(viewer, ".sgn-bar>*")).toContain("pointer-events:auto");
    // Its words and disabled buttons sit on their own opaque, rounded token surface, so the white page never shows through them.
    const tools = declarations(viewer, ".pub-frame .sgn-tools");
    expect(tools).toContain("background:var(--card)");
    expect(tools).toMatch(/border-radius:\d+px/);
    expect(tools).toContain("box-shadow:var(--shadow)");
    // The staff preview keeps its plain row.
    expect(declarations(viewer, ".sgn-tools")).not.toContain("background");
    expect(declarations(sign, ".sgn-head")).toContain("position:sticky");
    expect(declarations(sign, ".sgn-head")).toContain("background:var(--card)");
    expect(declarations(viewer, ".sgn-docs")).not.toContain("background");
    expect(declarations(viewer, ".sgn-app")).not.toContain("background");
    expect(declarations(sign, ".phone-page")).not.toContain("background");
  });
});
