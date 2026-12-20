import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { PublicFormInfoText } from "./PublicFormInfoText";

const BASE_BLOCK: InfoBlock = {
  kind: "text",
  level: null,
  title: null,
  body: { kind: "text", text: "Read this first." },
  url: null,
  tint: null,
  bare: false,
  inline: false,
  padding: null,
  invalidUrl: false,
};

describe("PublicFormInfoText", () => {
  it("renders nothing for an empty body", () => {
    expect(renderToStaticMarkup(<PublicFormInfoText info={({ ...BASE_BLOCK, body: null })} />)).toBe("");
  });

  it("marks a bare block and a tinted block with class names only", () => {
    const html = renderToStaticMarkup(<PublicFormInfoText info={({ ...BASE_BLOCK, bare: true, tint: "amber" })} />);
    expect(html).toContain("pub-info-bare");
    expect(html).toContain("pub-tint-amber");
    expect(html).not.toContain("#");
  });

  it("writes padding as inline pixel values from the block", () => {
    const html = renderToStaticMarkup(<PublicFormInfoText info={({ ...BASE_BLOCK, padding: { top: 12, right: 4, bottom: 0, left: 8 } })} />);
    expect(html).toContain("padding-top:12px");
    expect(html).toContain("padding-left:8px");
  });

  it("keeps a sanitised html table", () => {
    const html = renderToStaticMarkup(
      <PublicFormInfoText info={({ ...BASE_BLOCK, body: { kind: "html", html: "<table><tr><td>Fee</td></tr></table>" } })} />,
    );
    expect(html).toContain("<table><tr><td>Fee</td></tr></table>");
  });

  it("escapes text with a less-than sign", () => {
    const html = renderToStaticMarkup(<PublicFormInfoText info={({ ...BASE_BLOCK, body: { kind: "text", text: "a < b" } })} />);
    expect(html).toContain("a &lt; b");
  });

  it("writes only the stored padding sides, leaving the others to the box's own padding", () => {
    const html = renderToStaticMarkup(<PublicFormInfoText info={({ ...BASE_BLOCK, padding: { top: null, right: 24, bottom: null, left: 24 } })} />);
    expect(html).toContain("padding-right:24px");
    expect(html).toContain("padding-left:24px");
    expect(html).not.toContain("padding-top");
    expect(html).not.toContain("padding-bottom");
  });
});
