import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { WizardNav, type WizardNavProps } from "./WizardNav";

function render(overrides: Partial<WizardNavProps> = {}) {
  return renderToStaticMarkup(
    <WizardNav reason={null} note={null} primary={{ label: "Next: configure", shortLabel: "Next", onClick: vi.fn() }} {...overrides} />,
  );
}

describe("WizardNav", () => {
  it("lays out Back, reason, note, Discard, Save & Exit, then the primary button, in that order", () => {
    const html = render({
      onBack: vi.fn(),
      reason: "Pick a template first.",
      note: "Draft saved 14:05",
      discard: <button type="button">Discard draft</button>,
      saveExit: { onClick: vi.fn(), disabled: false },
      primary: { label: "Next: configure", shortLabel: "Next", onClick: vi.fn(), disabled: true },
    });
    const order = ["Back", "Pick a template first.", "Draft saved 14:05", "Discard draft", "Save &amp; Exit", "Next: configure"].map((text) => html.indexOf(text));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("is a floating bar with the batch steps label", () => {
    const html = render();
    expect(html).toContain('class="floatbar gen-nav"');
    expect(html).toContain('aria-label="Batch steps controls"');
  });

  it("has no Back button without onBack", () => {
    expect(render()).not.toContain(">Back<");
    expect(render({ onBack: vi.fn() })).toContain(">Back<");
  });

  it("puts another way on just before the primary button, and keeps its line on a phone when asked", () => {
    const html = render({ second: { label: "Save as drafts", shortLabel: "Save drafts", onClick: vi.fn() }, info: "2 envelopes go to 3 people by email.", keepInfo: true });
    expect(html.indexOf("Save as drafts")).toBeLessThan(html.indexOf("Next: configure"));
    expect(html).not.toContain("is-info");
    expect(render({ info: "ZZ" })).toContain("is-info");
  });

  it("has no Save & Exit without saveExit", () => {
    expect(render()).not.toContain("Save &amp; Exit");
    expect(render({ saveExit: { onClick: vi.fn(), disabled: true, title: "Add a template first, then save the draft." } })).toContain("Save &amp; Exit");
  });

  it("disables the primary and links the reason to it when a reason is given", () => {
    const html = render({ reason: "Pick a template first.", primary: { label: "Next: configure", shortLabel: "Next", onClick: vi.fn() } });
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain("Pick a template first.");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*<span class="floatbar-long">Next: configure<\/span>/);
  });

  it("renders the primary as a link to its href", () => {
    const html = render({ primary: { label: "Open generated documents", shortLabel: "Open", href: "/documents/generated" } });
    expect(html).toMatch(/<a[^>]*href="\/documents\/generated"/);
    expect(html).toContain('aria-label="Open generated documents"');
  });

  it("renders a disabled primary while generating", () => {
    const html = render({ primary: { label: "Generating…", shortLabel: "Generating…", disabled: true } });
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*<span class="floatbar-long">Generating…<\/span>/);
  });

  it("has long and short label spans for the bar's two widths", () => {
    const html = render({ primary: { label: "Generate 3 drafts", shortLabel: "Generate", onClick: vi.fn() } });
    expect(html).toContain('<span class="floatbar-long">Generate 3 drafts</span>');
    expect(html).toContain('<span class="floatbar-short">Generate</span>');
  });

  it("shows a failed note as an error and a normal note as a footnote, both as status", () => {
    const failed = render({ note: "Not saved", noteFailed: true });
    expect(failed).toMatch(/<span class="form-error" role="status">Not saved<\/span>/);
    const normal = render({ note: "Draft saved" });
    expect(normal).toMatch(/<span class="foot-note" role="status">Draft saved<\/span>/);
  });
});
