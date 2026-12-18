import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HiddenColumnsNote } from "./HiddenColumnsNote";

describe("HiddenColumnsNote", () => {
  it("renders nothing when no column is hidden", () => {
    expect(renderToStaticMarkup(<HiddenColumnsNote labels={[]} showAll={false} onToggle={() => {}} />)).toBe("");
  });
  it("names the hidden columns and offers to show them all", () => {
    const html = renderToStaticMarkup(<HiddenColumnsNote labels={["ZZ UX TEST One", "Two"]} showAll={false} onToggle={() => {}} />);
    expect(html).toContain("Hidden to fit: ZZ UX TEST One, Two.");
    expect(html).toContain("Show all columns");
    expect(html).toContain('type="button"');
    expect(html).toContain('class="foot-note t-hidden-note"');
  });
  it("offers to fit back to the width while every column is shown", () => {
    const html = renderToStaticMarkup(<HiddenColumnsNote labels={["ZZ UX TEST One"]} showAll onToggle={() => {}} />);
    expect(html).toContain("Fit to width");
    expect(html).not.toContain("Hidden to fit");
  });
});
