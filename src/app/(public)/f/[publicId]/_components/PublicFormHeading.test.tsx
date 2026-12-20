import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { PublicFormHeading } from "./PublicFormHeading";

const BASE_BLOCK: InfoBlock = {
  kind: "heading",
  level: 2,
  title: "About you",
  body: null,
  url: null,
  tint: null,
  bare: false,
  inline: false,
  padding: null,
  invalidUrl: false,
};

describe("PublicFormHeading", () => {
  it("maps level 1, 2 and 3 to h2, h3 and h4", () => {
    expect(renderToStaticMarkup(<PublicFormHeading info={({ ...BASE_BLOCK, level: 1 })} />)).toContain("<h2");
    expect(renderToStaticMarkup(<PublicFormHeading info={({ ...BASE_BLOCK, level: 2 })} />)).toContain("<h3");
    expect(renderToStaticMarkup(<PublicFormHeading info={({ ...BASE_BLOCK, level: 3 })} />)).toContain("<h4");
  });

  it("escapes markup in the title", () => {
    const html = renderToStaticMarkup(<PublicFormHeading info={({ ...BASE_BLOCK, title: "<b>Bold</b>" })} />);
    expect(html).toContain("&lt;b&gt;Bold&lt;/b&gt;");
    expect(html).not.toContain("<b>Bold</b>");
  });

  it("renders the description as a note under the heading", () => {
    const html = renderToStaticMarkup(<PublicFormHeading info={({ ...BASE_BLOCK, body: { kind: "text", text: "Used for the file." } })} />);
    expect(html).toContain('<p class="foot-note">Used for the file.</p>');
  });

  it("renders no paragraph without a description", () => {
    expect(renderToStaticMarkup(<PublicFormHeading info={BASE_BLOCK} />)).not.toContain("<p");
  });
});
