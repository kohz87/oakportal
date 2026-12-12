import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// Wizard rules that only show in a browser, pinned as text.
describe("new envelope wizard styles", () => {
  // The sheet cut into the rules inside its touch blocks and the rules every pointer gets.
  const sheet = css("esigning.css");
  const touch = [...sheet.matchAll(/@media \(pointer: coarse\) \{\n[\s\S]*?\n\}/g)].map((match) => match[0]).join("\n");
  const anyPointer = sheet.replaceAll(/@media \(pointer: coarse\) \{\n[\s\S]*?\n\}/g, "");

  it("gives a mouse corner handles on the selected field only, never larger than 40% of it", () => {
    expect(anyPointer).toContain(".pdf.fpage .fld .rz { display: none; width: min(12px, 30%); height: min(12px, 40%); }");
    expect(anyPointer).toContain(".pdf.fpage .fld.sel .rz { display: block; }");
    expect(touch).not.toContain("display: none");
    expect(touch).toContain("width: min(24px, 30%)");
  });

  it("lays the loading note over the page, so the page does not move when it goes", () => {
    expect(sheet).toContain(".esg-pdf { position: relative; }");
    expect(sheet).toContain(".esg-drawing { position: absolute; top: 0;");
    expect(sheet).toContain(".esg-pdf .esg-draw-error { position: absolute; top: 0;");
  });

  it("holds a thumbnail's height only until its page is drawn", () => {
    expect(sheet).toContain(".esg-thumb-page.wait { min-height: 96px; }");
    expect(sheet).not.toMatch(/\.esg-thumb-page \{[^}]*min-height/);
  });

  it("keeps the phone thumbnail row after the column rule, so it wins", () => {
    expect(sheet.indexOf("@media (max-width: 600px) { .esg-thumbs")).toBeGreaterThan(sheet.indexOf(".esg-thumbs { max-height: 70vh;"));
    expect(sheet).toContain(".esg-thumbs { max-height: none; overflow-y: hidden; padding: 2px 2px 6px; }");
  });

  it("shows keyboard focus on an overlapping field and keeps a long preview name clear of the close button", () => {
    expect(sheet.indexOf(".fld.ovl:focus-visible")).toBeGreaterThan(sheet.indexOf(".fld.ovl { outline"));
    expect(sheet).toContain(".esg-preview-large > h2 { padding-right: 44px; overflow-wrap: anywhere; }");
  });

  it("makes a problem link 44px on every touch screen", () => {
    expect(css("touch.css")).toContain(".esg-fix{min-height:44px}");
  });
});
