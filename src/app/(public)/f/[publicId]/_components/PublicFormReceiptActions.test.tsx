import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormReceiptActions } from "./PublicFormReceiptActions";

const receipt = { reference: "ABCD1234", downloadHref: "/f/abc/answers?t=x", canEmail: true, token: "tok" };

describe("PublicFormReceiptActions", () => {
  it("is a plain link and a plain form post, with no script and no download attribute", () => {
    const html = renderToStaticMarkup(<PublicFormReceiptActions publicId="abc" receipt={receipt} />);
    expect(html).toContain('href="/f/abc/answers?t=x"');
    expect(html).not.toContain(" download");
    expect(html).toContain('<form action="/f/abc/email-copy" method="post">');
    expect(html).toContain('name="r" value="tok"');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onClick");
  });
  it("shows nothing when both actions are off", () => {
    expect(renderToStaticMarkup(<PublicFormReceiptActions publicId="abc" receipt={{ ...receipt, downloadHref: null, canEmail: false }} />)).toBe("");
  });
});
