import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DocumentFileRow } from "./DocumentFileRow";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const LONG = "Shareholders agreement for the Tanjong Pagar warehouse extension and related side letters (final, signed).pdf";
const props = {
  name: LONG,
  detail: "3 pages · 2 KB",
  previewHref: "/documents/esigning/e1/documents/d1/file",
  downloadHref: "/documents/esigning/e1/documents/d1/file?download=1",
};

describe("DocumentFileRow", () => {
  it("shows the whole name in a title span, not the small grey one, so it is never cut", () => {
    const html = renderToStaticMarkup(<DocumentFileRow {...props} />);
    expect(html).toContain('<span class="esg-file-name"><svg');
    expect(html).toContain(LONG);
    expect(html).toContain("3 pages · 2 KB");
  });

  it("sets the icon beside the first line, with a long name wrapping next to it", () => {
    const css = readFileSync("src/styles/esigning-envelope.css", "utf8");
    expect(css).toContain(".li .a span.esg-file-name { display: flex; align-items: flex-start; gap: 8px; }");
    expect(css).toContain(".esg-file-name > svg { flex: none; margin-top: 3px; }");
  });

  it("labels Preview and Download with the name, and opens the preview in a new tab", () => {
    const html = renderToStaticMarkup(<DocumentFileRow {...props} />);
    expect(html).toContain('aria-label="Preview ' + LONG + '"');
    expect(html).toContain('aria-label="Download ' + LONG + '"');
    expect(html).toMatch(/<a[^>]*target="_blank"[^>]*aria-label="Preview /);
  });

  it("offers the original only when there is one", () => {
    expect(renderToStaticMarkup(<DocumentFileRow {...props} />)).not.toContain("More for");
    const withOriginal = renderToStaticMarkup(<DocumentFileRow {...props} originalHref="/documents/esigning/e1/documents/d1/file?download=1" />);
    expect(withOriginal).toContain("More for " + LONG);
  });
});
