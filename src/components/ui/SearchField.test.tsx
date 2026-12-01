import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SearchField } from "./SearchField";

const render = (props: Partial<Parameters<typeof SearchField>[0]> = {}) =>
  renderToStaticMarkup(<SearchField placeholder="Search tasks" value="" onChange={() => undefined} {...props} />);

describe("SearchField", () => {
  it("names the input with aria-label, not a wrapping label", () => {
    const html = render();
    expect(html).toContain('aria-label="Search tasks"');
    expect(html).not.toContain("<label");
  });
  it("has no clear button while the box is empty", () => {
    expect(render()).not.toContain("Clear search");
  });
  it("shows a Clear search button whenever there is text", () => {
    const html = render({ value: "acme" });
    expect(html).toContain('aria-label="Clear search"');
    expect(html).toContain('value="acme"');
  });
  it("shows a spinner and marks the box busy while results catch up", () => {
    expect(render({ value: "acme", busy: true })).toContain('aria-busy="true"');
    expect(render({ value: "acme", busy: true })).toContain("search-spin");
    expect(render({ value: "acme" })).not.toContain("search-spin");
  });
  it("always has a status line for screen readers, filled with the announcement", () => {
    expect(render()).toContain('role="status"');
    expect(render({ announcement: "3 results" })).toContain("3 results");
  });
  it("stops the text at the page's longest search", () => {
    expect(render({ maxLength: 100 })).toContain('maxLength="100"');
  });
});
