import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PageThumb } from "./PageThumb";

vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));

describe("PageThumb", () => {
  const render = (over: { on?: boolean; marked?: boolean; size?: { width: number; height: number } | null }) =>
    renderToStaticMarkup(
      <PageThumb
        src="/a.pdf"
        pageNumber={2}
        size={over.size === undefined ? { width: 595, height: 842 } : over.size}
        on={over.on ?? false}
        marked={over.marked ?? false}
        onPage={vi.fn()}
      />,
    );

  it("is a button named for its page", () => {
    const html = render({});
    expect(html).toMatch(/^<button type="button" class="sgn-thumb"/);
    expect(html).toContain('aria-label="Page 2"');
    expect(html).toContain('<span class="sgn-thumb-n">2</span>');
  });

  it("says when the signer has fields on the page, with a dot", () => {
    const html = render({ marked: true });
    expect(html).toContain('aria-label="Page 2, has your fields"');
    expect(html).toContain("sgn-thumb-dot");
  });

  it("is the current page when it is on screen", () => {
    const html = render({ on: true });
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("sgn-thumb on");
  });

  it("sizes its picture from the page's shape", () => {
    const html = render({});
    expect(html).toContain('width="160"');
    expect(html).toContain('height="226"');
  });
});
