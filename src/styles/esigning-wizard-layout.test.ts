import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// The layout rules of the wizard's cards and floating bar, pinned as text (a browser is not run here).
describe("new envelope wizard layout styles", () => {
  it("tints a chosen card from the app's tokens", () => {
    expect(css("data.css")).toContain(".card.card-chosen{background:var(--chosenBg)}");
    expect(css("tokens.css")).toContain("--chosenBg:color-mix(in srgb,var(--blueBg) 60%,var(--card))");
    expect(css("esigning-wizard.css")).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("stacks the Someone else form only inside the narrow cell", () => {
    const sheet = css("esigning-wizard.css");
    expect(sheet).toContain(".wiz-narrow-form .grid.esg-signer-form { grid-template-columns: minmax(0, 1fr); }");
    expect(sheet).not.toContain("container-type");
  });

  it("keeps the bar two rows on a phone and still under the field bar", () => {
    expect(css("floating-bar.css")).toContain(".floatbar-end { flex: 1 0 100%;");
    expect(css("esigning.css")).toContain("body:has(.fld-actbar:not(.inline)) .esg-nav { position: static; }");
  });

  it("sizes the Pinned row's plus, check mark and More button alike, and shows the count as plain muted text", () => {
    const wizard = css("esigning-wizard.css");
    const block = (selector: string) => wizard.match(new RegExp("(?:^|\\n)" + selector.replace(/[.>]/g, "\\$&") + " \\{([^}]*)\\}"))?.[1] ?? "";
    expect(block(".btn.sm.esg-pin-add")).toContain("width: 32px");
    expect(block(".esg-pin-row .colsel > .btn")).toMatch(/width: 32px[^}]*box-shadow: none/);
    expect(block(".esg-pin-added")).toContain("width: 32px");
    expect(block(".esg-pin-added")).toContain("height: 32px");
    expect(wizard).toMatch(/@media \(pointer: coarse\) \{ \.esg-pin-added \{ width: 44px; height: 44px; \} \}/);
    expect(block(".esg-pin-count")).toContain("color: var(--muted)");
    expect(block(".esg-pin-count")).not.toContain("background");
  });
});
