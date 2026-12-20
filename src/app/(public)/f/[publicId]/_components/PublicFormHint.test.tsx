import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormHint } from "./PublicFormHint";

describe("PublicFormHint", () => {
  it("renders plain text with its id", () => {
    const html = renderToStaticMarkup(<PublicFormHint id="f-hint" content={{ kind: "text", text: "As on your NRIC" }} />);
    expect(html).toContain('id="f-hint"');
    expect(html).toContain("As on your NRIC");
  });

  it("renders sanitised html inside the rich block", () => {
    const html = renderToStaticMarkup(<PublicFormHint id="f-hint" content={{ kind: "html", html: "<b>Bold</b>" }} />);
    expect(html).toContain('class="pub-rich"');
    expect(html).toContain("<b>Bold</b>");
  });

  it("escapes plain text so markup in it is shown as text", () => {
    const html = renderToStaticMarkup(<PublicFormHint id="f-hint" content={{ kind: "text", text: "<img src=x>" }} />);
    expect(html).toContain("&lt;img src=x&gt;");
  });
});
