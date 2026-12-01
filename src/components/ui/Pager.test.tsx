import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pager } from "./Pager";

describe("Pager", () => {
  it("shows the range and total", () => {
    const html = renderToStaticMarkup(<Pager page={2} pageSize={50} total={120} baseHref="/x" noun={["line", "lines"]} />);
    expect(html).toContain("51-100 of 120 lines");
  });
  it("marks a total that is cut off with a plus", () => {
    const html = renderToStaticMarkup(<Pager page={1} pageSize={50} total={2000} more baseHref="/x" noun={["line", "lines"]} />);
    expect(html).toContain("of 2000+ lines");
  });
});
