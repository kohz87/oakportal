import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormStateCard } from "./PublicFormStateCard";

describe("PublicFormStateCard", () => {
  it("shows the Oakportal mark on a closed form by default", () => {
    expect(renderToStaticMarkup(<PublicFormStateCard kind="closed" title="Intake" publicId="pub-made-up-1" frame={{ logo: "product", showFooter: true, firmName: "Kopi Lane" }} />)).toContain("<b>Oakportal</b>");
  });

  it("shows the firm's logo on a closed form", () => {
    const html = renderToStaticMarkup(<PublicFormStateCard kind="closed" title="Intake" publicId="pub-made-up-1" frame={{ logo: "firm", showFooter: true, firmName: "Kopi Lane" }} />);
    expect(html).toContain('src="/f/pub-made-up-1/logo"');
    expect(html).not.toContain("<b>Oakportal</b>");
  });

  it("shows no mark on a closed form that hides the logo", () => {
    const html = renderToStaticMarkup(<PublicFormStateCard kind="closed" title="Intake" publicId="pub-made-up-1" frame={{ logo: "none", showFooter: true, firmName: "Kopi Lane" }} />);
    expect(html).not.toContain("Oakportal");
  });

  it("keeps the Oakportal mark on a link that does not work", () => {
    expect(renderToStaticMarkup(<PublicFormStateCard kind="link-invalid" title="Intake" />)).toContain("<b>Oakportal</b>");
  });
});
