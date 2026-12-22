import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// NF7 (choices beside the label leave it the spare width; "Side by side" choices) and NF11 (a question's label lines up with its
// neighbour's when it has a "More information" pill or a tooltip).
const sheet = (name: string) => readFileSync(join(process.cwd(), "src/styles", name), "utf8");
const row = sheet("forms-choice-row.css");
const choices = sheet("forms-choices.css");
const info = sheet("forms-info.css");

describe("NF7: a choice list beside its label", () => {
  it("is only as wide as it needs, up to half; the label takes the rest", () => {
    expect(choices).toMatch(/\.pub-row-inline \{[^}]*grid-template-columns: minmax\(0, 1fr\) fit-content\(50%\);/);
  });

  it("keeps equal halves when a choice can open something under it, so nothing moves while the person ticks or types", () => {
    const wide = /@container pub-form \(min-width: 640px\) \{\s*\.pub-row-inline \{[\s\S]*?\n\}/.exec(choices)?.[0] ?? "";
    const halves = wide.indexOf(".pub-row-inline:has(.pub-opt-more) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }");
    expect(halves).toBeGreaterThan(wide.indexOf("fit-content(50%)"));
  });

  it("starts the choices at the left when there is no label or hint, keeping them full width", () => {
    const wide = /@container pub-form \(min-width: 640px\) \{\s*\.pub-row-inline \{[\s\S]*?\n\}/.exec(choices)?.[0] ?? "";
    const halves = wide.indexOf(".pub-row-inline:has(.pub-opt-more)");
    const alone = wide.indexOf(".pub-row-inline:not(:has(> .pub-label-line, > .pub-hint)) { display: flex; align-items: stretch; }");
    expect(halves).toBeGreaterThan(-1);
    expect(alone).toBeGreaterThan(halves);
  });
});

describe("NF7: side by side choices", () => {
  it("the sheet is loaded, after the choice styles it overrides", () => {
    const index = sheet("index.css");
    expect(index.indexOf('@import "./forms-choice-row.css";')).toBeGreaterThan(index.indexOf('@import "./forms-choices.css";'));
  });

  it("lays the options in one wrapping row", () => {
    const group = /fieldset\.fs\.pub-choice\.pub-choice-row \{([^}]*)\}/.exec(row)?.[1] ?? "";
    expect(group).toMatch(/flex-direction: row/);
    expect(group).toMatch(/flex-wrap: wrap/);
  });

  it("gives an option with detail text, an Other box or nested choices a line of its own", () => {
    for (const part of ["body", "more", "detail"]) expect(row).toContain(".pub-choice-row > .pub-opt:has(> .pub-opt-" + part + ")");
    expect(row).toMatch(/flex-basis: 100%/);
  });
});

describe("NF11: labels of one line of questions start level", () => {
  it("the label line shares a baseline, and gives the pill's lift back as row gap when the pill wraps", () => {
    expect(info).toMatch(/\.pub-label-line \{[^}]*align-items: baseline; gap: calc\(6px \+ var\(--lift\)\) 6px; \}/);
  });

  it("lifts the pill only when a label comes before it", () => {
    expect(info).toContain(".pub-label-line > .pub-label + .pub-more { margin-top: calc(-1 * var(--lift)); }");
  });

  it("lifts only where questions can sit side by side, so a stacked pill stays clear of the question above", () => {
    expect(info).toMatch(/\.pub-label-line \{ --lift: 0px;/);
    expect(info).toMatch(/@container pub-form \(min-width: 640px\) \{\s*\.pub-label-line \{ --lift: 12px; \}/);
  });

  it("lifts further on a narrow screen, where the pill has more top space", () => {
    expect(info).toMatch(/@media \(max-width: 760px\) \{\s*@container pub-form \(min-width: 640px\) \{\s*\.pub-label-line \{ --lift: 16px; \}/);
  });

  it("gives every head the same top space where the larger lift applies, so the pill stays clear and labels stay level", () => {
    // A choice question beside its label has no head, so its row takes the same space.
    expect(info).toMatch(/--lift: 16px; \}[^@]*?\.pub-head, \.pub-row-inline \{ padding-top: 10px; \}/);
  });

  it("the (i) button sits on the label without moving it or reaching into the box, with a mouse or on touch", () => {
    expect(info).toContain(".pub-label-line > .info-tip { align-self: flex-start; margin-block: -6px; }");
    expect(info).toMatch(/@media \(pointer: coarse\) \{\s*\.pub-label-line > \.info-tip \{ margin-block: -14px -6px; \}/);
  });
});
