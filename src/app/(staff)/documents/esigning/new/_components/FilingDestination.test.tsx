import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FilingDestination } from "./FilingDestination";

describe("FilingDestination", () => {
  it("shows a linked company, then its crumbs in order, with no note about a missing folder", () => {
    const html = renderToStaticMarkup(
      <FilingDestination info={{ company: "ZZ UX TEST Company", crumbs: ["Clients", "ZZ UX TEST Folder", "Signed documents", "2026"], linked: true }} />,
    );
    expect(html).toContain("ZZ UX TEST Company");
    expect(html.indexOf("Clients")).toBeLessThan(html.indexOf("ZZ UX TEST Folder"));
    expect(html.indexOf("ZZ UX TEST Folder")).toBeLessThan(html.indexOf("Signed documents"));
    expect(html.indexOf("Signed documents")).toBeLessThan(html.indexOf("2026"));
    expect(html).not.toContain("no linked SharePoint folder");
  });

  it("shows an ad hoc envelope's company with the note about the missing folder", () => {
    const html = renderToStaticMarkup(<FilingDestination info={{ company: "ZZ UX TEST Other", crumbs: ["Ad hoc signing", "2026"], linked: false }} />);
    expect(html).toContain("Ad hoc signing");
    expect(html).toContain("2026");
    expect(html).toContain("This company has no linked SharePoint folder.");
  });

  it("says No company when there is none, with no note", () => {
    const html = renderToStaticMarkup(<FilingDestination info={{ company: null, crumbs: ["Ad hoc signing", "2026"], linked: false }} />);
    expect(html).toContain("No company");
    expect(html).not.toContain("no linked SharePoint folder");
  });
});
