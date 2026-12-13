import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ViewerToolbar } from "./ViewerToolbar";

describe("ViewerToolbar", () => {
  // The button tag that carries an aria-label, so its disabled state can be read.
  function button(html: string, label: string): string {
    return html.split("<button").find((part) => part.includes('aria-label="' + label + '"')) ?? "";
  }

  it("turns zoom out off at the smallest step", () => {
    const html = renderToStaticMarkup(<ViewerToolbar zoom={0.5} onZoom={vi.fn()} openHref="/a.pdf" />);
    expect(button(html, "Zoom out")).toContain("disabled");
    expect(button(html, "Zoom in")).not.toContain("disabled");
  });

  it("turns zoom in off at the largest step", () => {
    const html = renderToStaticMarkup(<ViewerToolbar zoom={3} onZoom={vi.fn()} openHref="/a.pdf" />);
    expect(button(html, "Zoom in")).toContain("disabled");
  });

  it("opens the PDF in a new tab with a safe link", () => {
    const html = renderToStaticMarkup(<ViewerToolbar zoom={1} onZoom={vi.fn()} openHref="/s/t/documents/d1/file" />);
    expect(html).toContain('href="/s/t/documents/d1/file"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Open PDF");
  });

  it("names the document when no tab does", () => {
    expect(renderToStaticMarkup(<ViewerToolbar zoom={1} onZoom={vi.fn()} openHref="/a.pdf" name="Share transfer.pdf" />)).toContain(">Share transfer.pdf</b>");
  });
});
