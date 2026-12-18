import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FieldViewCard } from "./FieldViewCard";

const base = { docName: "ZZ UX TEST Lease.pdf", zoom: 1, onZoom: () => undefined, onFullScreen: () => undefined };

describe("FieldViewCard", () => {
  it("shows the document name, Full screen and the zoom controls", () => {
    const html = renderToStaticMarkup(<FieldViewCard {...base} showZoom />);
    expect(html).toContain("ZZ UX TEST Lease.pdf");
    expect(html).toContain("Full screen");
    expect(html).toContain("Zoom out");
    expect(html).toContain("Zoom in");
    expect(html).toContain("Fit width");
  });

  it("hides the zoom controls while full screen is open", () => {
    const html = renderToStaticMarkup(<FieldViewCard {...base} showZoom={false} />);
    expect(html).toContain("Full screen");
    expect(html).not.toContain("Zoom out");
    expect(html).not.toContain("Fit width");
  });
});
