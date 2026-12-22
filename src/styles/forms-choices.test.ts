import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(join(process.cwd(), "src/styles/forms-choices.css"), "utf8");

describe("forms-choices.css", () => {
  it("uses no hex colours", () => {
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("has a phone rule", () => {
    expect(CSS).toMatch(/@media \(max-width: 390px\)/);
  });

  it("has a focus style for the pill", () => {
    expect(CSS).toMatch(/\.pub-opt-pill:focus-within/);
  });

  it("the buttons layout lays its choices out in a wrapping row, not the column of .fs", () => {
    const rule = /\.pub-choice-buttons \{([^}]*)\}/.exec(CSS)?.[1] ?? "";
    expect(rule).toMatch(/flex-direction: row/);
    expect(rule).toMatch(/flex-wrap: wrap/);
  });

  it("the buttons group keeps its own gap and does not stretch pills into ovals", () => {
    const group = /fieldset\.fs\.pub-choice\.pub-choice-buttons \{([^}]*)\}/.exec(CSS)?.[1] ?? "";
    expect(group).toMatch(/gap: 8px/);
    expect(group).toMatch(/align-items: flex-start/);
  });

  it("a pill is one equal 36px height; a card with detail fills its row", () => {
    const pill = /\.pub-choice-buttons > \.pub-opt-pill \{([^}]*)\}/.exec(CSS)?.[1] ?? "";
    expect(pill).toMatch(/min-height: 36px/);
    expect(pill).toMatch(/max-width: 100%/);
    expect(/\.pub-choice-buttons > \.pub-opt-card \{([^}]*)\}/.exec(CSS)?.[1]).toMatch(/align-self: stretch/);
    // A shorter card in a stretched row keeps its label and detail at the top instead of sharing the spare height between them.
    expect(/\.pub-choice-buttons > \.pub-opt-card \{([^}]*)\}/.exec(CSS)?.[1]).toMatch(/align-content: flex-start/);
  });

  it("a choice hidden by a rule stays hidden in the buttons layout", () => {
    expect(CSS).toMatch(/\.pub-choice-buttons > \.pub-opt-pill\[hidden\] \{\s*display: none;/);
  });

  it("a pill with a tooltip keeps one row: the body and the tip wrap onto full lines inside it", () => {
    const pill = /\.pub-choice-buttons > \.pub-opt-pill \{([^}]*)\}/.exec(CSS)?.[1] ?? "";
    expect(pill).toMatch(/flex-flow: row wrap/);
    expect(pill).toMatch(/align-items: center/);
    expect(CSS).toMatch(/\.pub-opt-body,\s*\.pub-choice-buttons > \.pub-opt-pill > \.pub-opt-more \{[^}]*flex: 1 1 100%;[^}]*min-width: 0/);
  });

  it("fades only the label of a locked pill, not its tooltip", () => {
    expect(CSS).toMatch(/\.pub-opt-pill:has\(> label > input:disabled\) > label \{\s*opacity: 0\.7/);
    expect(CSS).not.toMatch(/\.pub-opt-pill:has\(> label > input:disabled\) \{\s*opacity/);
  });

  it("styles a locked (disabled) option and wraps full width on a phone", () => {
    expect(CSS).toMatch(/\.pub-opt-pill:has\(> label > input:disabled\)/);
    expect(CSS).toMatch(/@media \(max-width: 480px\) \{\s*\.pub-choice-buttons > \.pub-opt-pill \{\s*flex: 1 1 100%/);
  });

  it("gives an empty signature box the same red edge as an input", () => {
    expect(CSS).toMatch(/\.pub-sig-box\[aria-invalid="true"\] \{[^}]*border: 0;[^}]*box-shadow: inset 0 0 0 1\.5px var\(--red\)/);
  });

  it("is under 450 lines", () => {
    expect(CSS.split("\n").length).toBeLessThan(450);
  });
});
