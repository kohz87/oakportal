import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompanyMoreMenu } from "./CompanyMoreMenu";

describe("CompanyMoreMenu", () => {
  it("renders a closed menu button with the name for screen readers", () => {
    const html = renderToStaticMarkup(<CompanyMoreMenu>{<span>Menu item</span>}</CompanyMoreMenu>);
    expect(html).toContain('aria-label="More actions for this client"');
    expect(html).toContain('aria-expanded="false"');
  });

  it("keeps the items out of the markup while closed", () => {
    const html = renderToStaticMarkup(<CompanyMoreMenu>{<span>Menu item</span>}</CompanyMoreMenu>);
    expect(html).not.toContain("Menu item");
  });
});
