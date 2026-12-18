import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScrollBox } from "./ScrollBox";

const columns = [
  { key: "a", label: "A", px: 400 },
  { key: "b", label: "B", px: 384 },
];

describe("ScrollBox", () => {
  it("starts as a plain table box that remembers the width its columns need, with nothing hidden", () => {
    const html = renderToStaticMarkup(<ScrollBox columns={columns} extraPx={0}><table /></ScrollBox>);
    expect(html).toContain('class="t-scroll"');
    expect(html).toContain("--t-need:784px");
    expect(html).toContain("data-box=");
    expect(html).not.toContain("data-over");
    expect(html).not.toContain("<style");
    expect(html).not.toContain("Hidden to fit");
  });
  it("counts the row-actions cell in the width it needs", () => {
    expect(renderToStaticMarkup(<ScrollBox columns={columns} extraPx={104}><table /></ScrollBox>)).toContain("--t-need:888px");
  });
});
