import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WizardRow } from "./WizardRow";

describe("WizardRow", () => {
  it("puts the wide card first, then the narrow one", () => {
    const html = renderToStaticMarkup(<WizardRow wide={<i>Wide card</i>} narrow={<i>Narrow card</i>} />);
    expect(html.indexOf("Wide card")).toBeLessThan(html.indexOf("Narrow card"));
    expect(html).toContain('<div class="grow esg-col">');
    expect(html).toContain('<div class="side-col wiz-side esg-col-still">');
  });

  it("keeps the column width with nothing beside", () => {
    const html = renderToStaticMarkup(<WizardRow wide={<i>Wide card</i>} narrow={false} />);
    expect(html).toContain("wiz-gap");
    expect(html).toContain('aria-hidden="true"');
  });
});
