import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormCopyButton } from "./PublicFormCopyButton";

describe("PublicFormCopyButton", () => {
  it("renders nothing on the server, so the no-script page shows only the read-only box", () => {
    expect(renderToStaticMarkup(<PublicFormCopyButton text="https://example.test/f/x" inputId="resume-link" />)).toBe("");
  });

  it("never makes a submit button", () => {
    const html = renderToStaticMarkup(<PublicFormCopyButton text="x" inputId="resume-link" />);
    expect(html).not.toContain('type="submit"');
  });
});
