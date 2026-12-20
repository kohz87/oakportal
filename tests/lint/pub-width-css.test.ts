import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The side-by-side grid is a container query, so a narrowed phone-width builder preview stacks like a phone, not like a
// desktop. Every width rule must sit inside a container query of the form's own width (640px or more: a desktop or tablet), and the new rules use no hard-coded colour.
const css = readFileSync(join(process.cwd(), "src/styles/forms.css"), "utf8");

// The text of each container query that tests for 640px or more, with its position in the file.
const WIDE_BLOCKS = [...css.matchAll(/@container\s+pub-form\s*\(min-width:\s*640px\)\s*\{/g)].map((match) => {
  const start = (match.index ?? 0) + match[0].length;
  let depth = 1;
  let at = start;
  while (at < css.length && depth > 0) {
    if (css[at] === "{") depth += 1;
    if (css[at] === "}") depth -= 1;
    at += 1;
  }
  return { start, end: at - 1, text: css.slice(start, at - 1) };
});

describe("public form width CSS", () => {
  it("every .pub-w- rule sits inside the form's 640px container query", () => {
    const occurrences = [...css.matchAll(/\.pub-w-\d+/g)].map((match) => match.index ?? -1);
    expect(occurrences.length).toBeGreaterThan(0);
    const outside = occurrences.filter((index) => !WIDE_BLOCKS.some((block) => index >= block.start && index < block.end));
    expect(outside).toEqual([]);
  });

  it("a repeating section's entry is a grid whose cells take the same widths", () => {
    expect(css).toMatch(/\.pub-rep-entry\s*\{[^}]*display:\s*grid/);
    for (const width of [25, 33, 50, 66, 75]) {
      expect(css).toContain(".pub-rep-entry > .pub-w-" + width + " {");
      expect(css).toContain(".pub-rep-entry > .pub-w-" + width + ".pub-new {");
    }
  });

  it("the new width rules use no hard-coded colour", () => {
    for (const block of WIDE_BLOCKS) expect(block.text).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("a rule-hidden cell stays hidden: any display set on a rule cell excludes [hidden]", () => {
    const rules = [...css.matchAll(/([^{}]*fieldset\.pub-rule\.pub-cell[^{}]*)\{([^}]*)\}/g)].filter((m) => /display\s*:/.test(m[2]));
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule[1]).toContain(":not([hidden])");
  });

  it("the builder canvas is styled from its parent's container query, and a new row keeps its width", () => {
    // A container cannot be styled by its own query: the container is .frm-section, the grid is .frm-canvas.
    expect(css).toMatch(/\.frm-section\s*\{[^}]*container-type:\s*inline-size/);
    expect(css).not.toMatch(/\.frm-canvas\s*\{[^}]*container-type/);
    // The canvas gets about 680px of its own width on a 1280px laptop: the grid must start at 640px, not 768px.
    expect(css).toMatch(/@container frm-canvas \(min-width: 640px\)/);
    expect(css).not.toMatch(/@container frm-canvas \(min-width: 7/);
    for (const width of [25, 33, 50, 66, 75]) expect(css).toMatch(new RegExp("\\.frm-w-" + width + "\\.frm-new\\s*\\{\\s*grid-column:\\s*1 / span"));
    expect(css).not.toMatch(/\.frm-new\s*\{\s*grid-column-start/);
  });
});
