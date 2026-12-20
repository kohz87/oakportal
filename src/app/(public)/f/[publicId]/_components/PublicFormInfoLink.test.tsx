import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { PublicFormInfoLink } from "./PublicFormInfoLink";

const BASE_LINK: InfoBlock = {
  kind: "link",
  level: null,
  title: "Visit <b>us</b>",
  body: null,
  url: "https://example.test/",
  tint: null,
  bare: false,
  inline: false,
  padding: null,
  invalidUrl: false,
};

describe("PublicFormInfoLink", () => {
  it("opens in a new tab with safe relations", () => {
    const html = renderToStaticMarkup(<PublicFormInfoLink info={BASE_LINK} preview={false} />);
    expect(html).toContain('href="https://example.test/"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("(opens in a new tab)");
  });

  it("escapes hostile link text", () => {
    const html = renderToStaticMarkup(<PublicFormInfoLink info={BASE_LINK} preview={false} />);
    expect(html).toContain("Visit &lt;b&gt;us&lt;/b&gt;");
    expect(html).not.toContain("<b>us</b>");
  });

  it("renders nothing for a missing address to the public", () => {
    expect(renderToStaticMarkup(<PublicFormInfoLink info={({ ...BASE_LINK, url: null, invalidUrl: true })} preview={false} />)).toBe("");
  });

  it("shows a staff note for a missing address in the preview", () => {
    expect(renderToStaticMarkup(<PublicFormInfoLink info={({ ...BASE_LINK, url: null, invalidUrl: true })} preview={true} />)).toContain("Staff note");
  });

  it("uses the block's stored padding and tint", () => {
    const html = renderToStaticMarkup(<PublicFormInfoLink info={{ ...BASE_LINK, tint: "green", padding: { top: 4, right: null, bottom: null, left: null } }} preview={false} />);
    expect(html).toContain("padding-top:4px");
    expect(html).toContain("pub-tint-green");
  });
});
