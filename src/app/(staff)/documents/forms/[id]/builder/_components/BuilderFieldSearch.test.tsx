import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BuilderFieldSearch } from "./BuilderFieldSearch";

describe("BuilderFieldSearch", () => {
  it("labels the box Search questions", () => {
    const html = renderToStaticMarkup(<BuilderFieldSearch value="" onChange={() => undefined} count={12} total={12} />);
    expect(html).toContain("Search questions");
    expect(html).toContain('type="search"');
  });

  it("says how many questions match out of the total", () => {
    const html = renderToStaticMarkup(<BuilderFieldSearch value="email" onChange={() => undefined} count={3} total={12} />);
    expect(html.replaceAll("<!-- -->", "")).toContain("3 of 12 questions");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('value="email"');
  });
});
