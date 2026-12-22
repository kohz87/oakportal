import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageHead } from "./PageHead";

describe("PageHead's Back button", () => {
  it("is a link to the parent page when one is given", () => {
    const html = renderToStaticMarkup(<PageHead title="ZZ UX TEST" back="/companies" />);
    expect(html).toMatch(/<a [^>]*href="\/companies"[^>]*>.*Back<\/a>/);
  });
  it("is absent on a page without a parent", () => {
    expect(renderToStaticMarkup(<PageHead title="ZZ UX TEST" />)).not.toContain("Back");
  });
});
