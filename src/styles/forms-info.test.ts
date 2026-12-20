import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/styles/forms-info.css"), "utf8");

describe("forms-info.css", () => {
  it("uses tokens only: no hex colours and no rgb or hsl functions", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(/);
    expect(css).not.toMatch(/\bhsla?\(/);
  });

  it("defines every tint class", () => {
    for (const tint of ["grey", "blue", "green", "amber", "red", "violet"]) {
      expect(css).toContain(".pub-tint-" + tint);
    }
  });

  it("hides a card whose children are all hidden rule wrappers", () => {
    expect(css).toContain(".pub-card:not(:has(> :not(fieldset[hidden])))");
  });

  it("anchors a hover tip to the label line at full width, so it cannot run off a phone screen", () => {
    expect(css).toContain(".pub-label-line .info-tip { position: static; }");
    expect(css).toMatch(/\.pub-label-line \.info-tip-pop \{[^}]*inset-inline: 0/);
  });

  it("gives an info block a box, and keeps the FAQ main toggle's arrow", () => {
    expect(css).toMatch(/\.pub-info \{[^}]*border: 1px solid var\(--hair\)/);
    expect(css).toContain("summary.pub-faq-head { display: list-item;");
    expect(css).toContain(".pub-faq-list { display: grid;");
  });
});
