import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScrollBox } from "./ScrollBox";

describe("ScrollBox", () => {
  it("starts as a plain table box that remembers the width its columns need", () => {
    const html = renderToStaticMarkup(<ScrollBox need={784}><table /></ScrollBox>);
    expect(html).toContain('class="t-scroll"');
    expect(html).toContain("--t-need:784px");
    expect(html).not.toContain("data-cards");
  });
});
