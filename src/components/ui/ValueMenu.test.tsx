import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ValueMenu } from "./ValueMenu";

const items = [
  { value: "ACTIVE", label: "Active", current: true },
  { value: "DORMANT", label: "Dormant" },
];

const render = (disabled?: boolean) =>
  renderToStaticMarkup(<ValueMenu label="Change client stage" value="Active" items={items} onPick={() => undefined} disabled={disabled} />);

describe("ValueMenu", () => {
  it("shows the value in bold with a chevron, on a button that is a closed disclosure button", () => {
    const html = render();
    expect(html).toContain("<b>Active</b>");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/<button[^>]*class="value-menu"/);
    expect(html).toContain("<svg");
  });

  it("keeps the items out of the markup while closed", () => {
    const html = render();
    expect(html).not.toContain("Dormant");
    expect(html).not.toContain("value-menu-item");
  });

  it("renders a disabled button when disabled", () => {
    expect(render(true)).toMatch(/<button[^>]*disabled=""/);
  });
});
