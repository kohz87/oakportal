import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MenuPop } from "./MenuPop";

describe("MenuPop", () => {
  it("is a named group, so a screen reader announces what the popover is", () => {
    const html = renderToStaticMarkup(<MenuPop label="More actions" id="m1"><a href="/x">Item</a></MenuPop>);
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="More actions"');
    expect(html).toContain('class="pop"');
  });
});
