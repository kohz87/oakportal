import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InfoTintPicker } from "./InfoTintPicker";

describe("InfoTintPicker", () => {
  it("offers None first and then the seven tints", () => {
    const html = renderToStaticMarkup(<InfoTintPicker value={null} onChange={() => {}} />);
    expect(html.match(/type="radio"/g)).toHaveLength(7);
    expect(html.indexOf("None")).toBeLessThan(html.indexOf("Blue"));
    expect(html).toContain("tint-blue");
  });

  it("marks the chosen swatch and no other", () => {
    const html = renderToStaticMarkup(<InfoTintPicker value="green" onChange={() => {}} />);
    const checked = html.match(/<input[^>]*checked=""[^>]*>/g) ?? [];
    expect(checked).toHaveLength(1);
    expect(checked[0]).toContain('value="green"');
  });

  it("gives each swatch a visible name", () => {
    const html = renderToStaticMarkup(<InfoTintPicker value={null} onChange={() => {}} />);
    expect(html).toContain('<span class="tint-name">None</span>');
    expect(html).toContain('<span class="tint-name">Violet</span>');
    expect(html).not.toContain("#");
  });
});
