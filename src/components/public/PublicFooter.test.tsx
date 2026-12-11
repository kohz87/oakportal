import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFooter } from "./PublicFooter";

describe("the client page footer", () => {
  it("names the workspace's firm", () => {
    expect(renderToStaticMarkup(<PublicFooter firmName="Oaktree Demo" />)).toBe('<p class="auth-foot">Oakportal · Oaktree Demo</p>');
  });

  it("shows only the product name when no firm is known", () => {
    expect(renderToStaticMarkup(<PublicFooter />)).toBe('<p class="auth-foot">Oakportal</p>');
    expect(renderToStaticMarkup(<PublicFooter firmName={null} />)).toBe('<p class="auth-foot">Oakportal</p>');
    expect(renderToStaticMarkup(<PublicFooter firmName="   " />)).toBe('<p class="auth-foot">Oakportal</p>');
  });
});
