import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormResumeLink } from "./PublicFormResumeLink";

const render = (expiresText: string | null = "15 Jan 2027") =>
  renderToStaticMarkup(<PublicFormResumeLink url="https://forms.example.test/f/abc?draft=tok" expiresText={expiresText} emailAction="/f/abc/email-draft" draftToken="tok" />);

describe("PublicFormResumeLink", () => {
  it("shows the link in a read-only box and the real expiry day", () => {
    const out = render();
    expect(out).toContain('value="https://forms.example.test/f/abc?draft=tok"');
    expect(out).toContain("readOnly");
    expect(out).toContain("Your answers are kept until 15 Jan 2027.");
    expect(out).not.toContain("30 days");
  });

  it("draws no Copy button on the server, so a page without script has only the box", () => {
    expect(render()).not.toContain("Copy link");
  });

  it("offers a plain form to email the link, posting to the page's own route with the draft", () => {
    const out = render();
    expect(out).toContain('action="/f/abc/email-draft"');
    expect(out).toContain('method="post"');
    expect(out).toContain('name="draft" value="tok"');
    expect(out).toContain('type="email"');
    expect(out).toContain("required");
    expect(out).toContain("Email me this link");
  });

  it("says nothing false when the expiry is unknown", () => {
    expect(render(null)).not.toContain("kept until");
  });
});
