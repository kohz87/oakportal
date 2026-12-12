import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ZoomControls } from "./ZoomControls";

describe("ZoomControls", () => {
  const countDisabled = (html: string) => (html.match(/disabled=""/g) ?? []).length;

  it("shows the zoom and disables only Fit width at fit", () => {
    const html = renderToStaticMarkup(<ZoomControls zoom={1} onZoom={() => undefined} />);
    expect(html).toContain("100%");
    expect(countDisabled(html)).toBe(1);
    expect(html).toMatch(/disabled=""[^>]*>Fit width</);
  });

  it("disables Zoom out at the smallest zoom", () => {
    const html = renderToStaticMarkup(<ZoomControls zoom={0.5} onZoom={() => undefined} />);
    expect(html).toMatch(/aria-label="Zoom out"[^>]*disabled=""|disabled=""[^>]*aria-label="Zoom out"/);
  });

  it("disables Zoom in at the largest zoom", () => {
    const html = renderToStaticMarkup(<ZoomControls zoom={3} onZoom={() => undefined} />);
    expect(html).toMatch(/aria-label="Zoom in"[^>]*disabled=""|disabled=""[^>]*aria-label="Zoom in"/);
  });
});
