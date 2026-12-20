import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormBrand } from "./PublicFormBrand";

describe("PublicFormBrand", () => {
  it("points at the form's logo route and names the firm", () => {
    const out = renderToStaticMarkup(<PublicFormBrand publicId="kl-abc123" firmName="Example Firm" />);
    expect(out).toContain('src="/f/kl-abc123/logo"');
    expect(out).toContain('alt="Example Firm logo"');
  });

  it("encodes the public id in the address", () => {
    const out = renderToStaticMarkup(<PublicFormBrand publicId="a b/c" firmName="" />);
    expect(out).toContain('src="/f/a%20b%2Fc/logo"');
  });

  it("uses a plain alt text without a firm name", () => {
    const out = renderToStaticMarkup(<PublicFormBrand publicId="kl-abc123" firmName="" />);
    expect(out).toContain('alt="Logo"');
  });
});
