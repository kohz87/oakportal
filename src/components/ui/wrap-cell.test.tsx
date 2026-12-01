import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { wrapCell } from "./wrap-cell";

describe("wrapCell", () => {
  it("cuts plain text with the clip class", () => {
    expect(renderToStaticMarkup(<>{wrapCell("A very long name")}</>)).toBe('<span class="cell-clip">A very long name</span>');
  });
  it("wraps other content in a limited box and leaves numbers and blanks alone", () => {
    expect(renderToStaticMarkup(<>{wrapCell(<a href="/x">Name</a>)}</>)).toBe('<div class="cell-wrap"><a href="/x">Name</a></div>');
    expect(wrapCell(5)).toBe(5);
    expect(wrapCell(null)).toBeNull();
  });
});
