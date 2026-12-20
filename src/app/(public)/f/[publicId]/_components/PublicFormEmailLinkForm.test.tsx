import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormEmailLinkForm } from "./PublicFormEmailLinkForm";

describe("PublicFormEmailLinkForm", () => {
  const html = renderToStaticMarkup(<PublicFormEmailLinkForm action="/f/abc?x=1" draftToken="tok-123" />);

  it("posts to the given action with the draft token as a hidden field", () => {
    expect(html).toContain('action="/f/abc?x=1"');
    expect(html).toContain('method="post"');
    expect(html).toContain('<input type="hidden" name="draft" value="tok-123"');
  });

  it("asks for a required email address", () => {
    expect(html).toContain('name="email"');
    expect(html).toContain('type="email"');
    expect(html).toContain("required");
    expect(html).toContain('maxLength="320"');
  });

  it("has no script attributes, so it works with script off", () => {
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("<script");
  });

  it("labels the box as the address, not as the button, and warns that only saved answers are in the link", () => {
    expect(html).toContain("Your email address");
    expect(html).toContain("save again first");
  });

  it("labels the button", () => {
    expect(html).toContain("Email me this link");
  });
});
