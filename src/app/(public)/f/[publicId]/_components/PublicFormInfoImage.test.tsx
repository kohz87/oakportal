import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { PublicFormInfoImage } from "./PublicFormInfoImage";

const BASE_IMAGE: InfoBlock = {
  kind: "image",
  level: null,
  title: "Office entrance",
  body: null,
  url: "https://example.test/entrance.png",
  tint: null,
  bare: false,
  inline: false,
  padding: null,
  invalidUrl: false,
};

describe("PublicFormInfoImage", () => {
  it("shows a secure image with its alt text and caption", () => {
    const html = renderToStaticMarkup(<PublicFormInfoImage info={({ ...BASE_IMAGE, body: { kind: "text", text: "Level 2" } })} preview={false} />);
    expect(html).toContain('src="https://example.test/entrance.png"');
    expect(html).toContain('alt="Office entrance"');
    expect(html).toContain("<figcaption>Level 2</figcaption>");
    expect(html).toContain('referrerPolicy="no-referrer"');
  });

  it("shows nothing to the public when the address was refused", () => {
    expect(renderToStaticMarkup(<PublicFormInfoImage info={({ ...BASE_IMAGE, url: null, invalidUrl: true })} preview={false} />)).toBe("");
  });

  it("shows a staff note in the preview when the address was refused", () => {
    const html = renderToStaticMarkup(<PublicFormInfoImage info={({ ...BASE_IMAGE, url: null, invalidUrl: true })} preview={true} />);
    expect(html).toContain("Staff note");
    expect(html).toContain("not a secure (https) address");
  });

  it("sets no error handler", () => {
    expect(renderToStaticMarkup(<PublicFormInfoImage info={BASE_IMAGE} preview={false} />)).not.toContain("onerror");
  });
});
