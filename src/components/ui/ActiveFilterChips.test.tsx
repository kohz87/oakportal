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
  it("has no Clear filters link without a clear address", () => {
    expect(renderToStaticMarkup(<ActiveFilterChips items={items} />)).not.toContain("Clear filters");
  });
});
