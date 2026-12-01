import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ActiveFilterChips } from "./ActiveFilterChips";

const items = [{ key: "status", label: "Status: Open", href: "/tasks" }];

describe("ActiveFilterChips", () => {
  it("shows nothing when no filter is on", () => {
    expect(renderToStaticMarkup(<ActiveFilterChips items={[]} clearHref="/tasks" />)).toBe("");
  });
  it("says Filtered by, shows a removable chip and a Clear filters link", () => {
    const html = renderToStaticMarkup(<ActiveFilterChips items={items} clearHref="/tasks" />);
    expect(html).toContain("Filtered by");
    expect(html).toContain("Status: Open");
    expect(html).toContain("Remove filter: Status: Open");
    expect(html).toContain("Clear filters");
  });
  it("cuts a very long name inside a chip and keeps the whole name as its hover title", () => {
    const long = "Z".repeat(200);
    const html = renderToStaticMarkup(<ActiveFilterChips items={[{ key: "company", label: long, href: "/tasks" }]} />);
    expect(html).toContain('<span class="chip-label" title="' + long + '">');
  });
  it("has no Clear filters link without a clear address", () => {
    expect(renderToStaticMarkup(<ActiveFilterChips items={items} />)).not.toContain("Clear filters");
  });
});
