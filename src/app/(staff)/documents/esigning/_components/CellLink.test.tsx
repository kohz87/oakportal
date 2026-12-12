import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CellLink } from "./CellLink";

describe("CellLink", () => {
  it("links to the envelope, is out of the tab order, and shows the full text on hover", () => {
    const html = renderToStaticMarkup(
      <CellLink
        href="/documents/esigning/e1?back=x"
        title="Kopi Lane Holdings Pte. Ltd."
      >
        Kopi Lane Holdings
      </CellLink>,
    );
    expect(html).toContain('href="/documents/esigning/e1?back=x"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('title="Kopi Lane Holdings Pte. Ltd."');
    expect(html).toContain("Kopi Lane Holdings");
  });
});
