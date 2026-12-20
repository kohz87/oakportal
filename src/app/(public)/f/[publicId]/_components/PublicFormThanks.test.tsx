import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormThanks } from "./PublicFormThanks";

const base = { publicId: "pub-made-up-1", heading: "Thank you", message: "We have your answers.", receipt: null, notice: null, expired: false };

describe("PublicFormThanks", () => {
  it("shows the Oakportal mark by default", () => {
    const html = renderToStaticMarkup(<PublicFormThanks {...base} />);
    expect(html).toContain("<b>Oakportal</b>");
  });

  it("shows the firm's logo instead of the Oakportal mark", () => {
    const html = renderToStaticMarkup(<PublicFormThanks {...base} frame={{ logo: "firm", showFooter: true, firmName: "Kopi Lane" }} />);
    expect(html).toContain('src="/f/pub-made-up-1/logo"');
    expect(html).not.toContain("<b>Oakportal</b>");
  });

  it("shows no mark at all when the form hides the logo", () => {
    const html = renderToStaticMarkup(<PublicFormThanks {...base} frame={{ logo: "none", showFooter: true, firmName: "Kopi Lane" }} />);
    expect(html).not.toContain("Oakportal");
    expect(html).not.toContain("/logo");
  });
});
