import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageThumb } from "./PageThumb";

describe("PageThumb", () => {
  it("shows the current page with its fields counted and marked in the signer's colour, and a loading mark", () => {
    const html = renderToStaticMarkup(
      <PageThumb src="x" page={2} current marks={[{ key: "1", colour: "var(--signer-0)", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 } }]} onPage={() => undefined} />,
    );
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-label="Page 2, 1 field"');
    expect(html).toContain("--c:var(--signer-0)");
    expect(html).toContain("…");
  });

  it("is not marked current and has no aria-current when there are no fields", () => {
    const html = renderToStaticMarkup(<PageThumb src="x" page={1} current={false} marks={[]} onPage={() => undefined} />);
    expect(html).not.toContain("aria-current");
    expect(html).toContain('aria-label="Page 1"');
  });
});
