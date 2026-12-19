import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// A clickable folder name or path part is underlined; the current folder and text-only parts are not. Read as text, rule by rule.
const sheet = readFileSync(join(__dirname, "pickers.css"), "utf8").replaceAll(/\/\*[\s\S]*?\*\//g, "");
const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
  selectors: match[1]!.split(",").map((selector) => selector.trim()),
  body: match[2]!,
}));
// The rules whose selector list names this selector exactly (".pk-crumb" is not ".pk-crumbs" or ".pk-crumb:hover").
const rulesFor = (selector: string) => rules.filter((rule) => rule.selectors.includes(selector));

const clickable = [".pk-crumb", ".pk-link", ".pk-crumb:hover", ".pk-link:hover", ".pk-crumb:focus-visible", ".pk-link:focus-visible"];
const plain = [".pk-plain", ".pk-crumbs [aria-current]"];

describe("picker links and path parts", () => {
  it.each(clickable)("underlines %s, so a clickable name looks clickable", (selector) => {
    const found = rulesFor(selector);
    expect(found.length).toBeGreaterThan(0);
    // A later rule may only change the colour or padding; at least one rule for the selector must set the underline, and none may take it off.
    expect(found.some((rule) => /text-decoration:\s*underline/.test(rule.body))).toBe(true);
    for (const rule of found) expect(rule.body).not.toMatch(/text-decoration:\s*none/);
  });

  it.each(clickable)("uses only theme tokens (no literal colour) in %s", (selector) => {
    for (const rule of rulesFor(selector)) {
      expect(rule.body).not.toContain("#");
      expect(rule.body).not.toContain("rgb(");
    }
  });

  it.each(plain)("does not underline %s, which is current or text only", (selector) => {
    const found = rulesFor(selector);
    expect(found.length).toBeGreaterThan(0);
    for (const rule of found) expect(rule.body).not.toMatch(/underline/);
  });
});

// On touch screens a folder name keeps a 44 px tap area without making its row taller than a PDF row, and a busy (disabled) one is muted.
describe("folder names on touch screens and while busy", () => {
  const touch = readFileSync(join(__dirname, "touch.css"), "utf8").replace(/\s+/g, "");
  it("puts the 44 px tap area on a pseudo-element: no padding on the clamped name, no row-growing minimum height", () => {
    expect(touch).toContain(".pk-link{position:relative}");
    expect(touch).toMatch(/\.pk-link::after\{[^}]*position:absolute[^}]*height:44px/);
    expect(touch).not.toMatch(/\.pk-link\{[^}]*padding/);
    const sizeList = touch.slice(touch.indexOf(".btn,.chip"), touch.indexOf("{min-width:44px;min-height:44px}"));
    expect(sizeList).not.toContain(".pk-link");
  });
  it("mutes a disabled folder name, also on hover", () => {
    expect(rulesFor(".pk-link:disabled").length).toBeGreaterThan(0);
    expect(rulesFor(".pk-link:disabled:hover")[0]!.body).toContain("color: var(--muted)");
  });
});
