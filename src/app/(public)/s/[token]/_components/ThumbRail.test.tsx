import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ThumbRail } from "./ThumbRail";

vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));

describe("ThumbRail", () => {
  it("draws nothing for a one-page document", () => {
    const html = renderToStaticMarkup(
      <ThumbRail src="/a.pdf" sizes={[]} pageCount={1} page={1} marked={[]} onPage={vi.fn()} />,
    );
    expect(html).toBe("");
  });

  it("lists every page as a thumbnail in a labelled navigation", () => {
    const html = renderToStaticMarkup(
      <ThumbRail src="/a.pdf" sizes={[]} pageCount={3} page={2} marked={[1]} onPage={vi.fn()} />,
    );
    expect(html).toContain('aria-label="Pages"');
    expect(html.match(/<button type="button" class="sgn-thumb/g)?.length).toBe(3);
    expect(html).toContain('aria-label="Page 1, has your fields"');
    expect(html).toContain('aria-label="Page 3"');
  });

  it("turns the mark into a tick once the page's fields are filled", () => {
    const html = renderToStaticMarkup(<ThumbRail src="/a.pdf" sizes={[]} pageCount={3} page={1} marked={[1, 2]} done={[1]} onPage={vi.fn()} />);
    expect(html).toContain('aria-label="Page 1, your fields are done"');
    expect(html).toContain('aria-label="Page 2, has your fields"');
    expect(html.match(/sgn-thumb-done/g)?.length).toBe(1);
    expect(html.match(/sgn-thumb-dot/g)?.length).toBe(1);
  });

  it("marks the page on screen as the current one", () => {
    const html = renderToStaticMarkup(
      <ThumbRail src="/a.pdf" sizes={[]} pageCount={3} page={2} marked={[]} onPage={vi.fn()} />,
    );
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toContain('aria-label="Page 2"');
  });
});
