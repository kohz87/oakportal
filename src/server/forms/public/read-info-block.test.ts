import { describe, expect, it } from "vitest";
import { readInfoBlock, type InfoBlockRow } from "./read-info-block";

const BASE: InfoBlockRow = {
  type: "PARAGRAPH",
  inputType: "info_text",
  label: null,
  subtext: null,
  helpText: null,
  placeholder: null,
  validation: null,
};

describe("readInfoBlock", () => {
  it("returns null for fields that are not info blocks", () => {
    expect(readInfoBlock({ ...BASE, type: "SHORT_TEXT" })).toBeNull();
    expect(readInfoBlock({ ...BASE, type: "PAGE_BREAK" })).toBeNull();
  });

  it("reads an info_text body from subtext", () => {
    const block = readInfoBlock({ ...BASE, subtext: "Read this first." });
    expect(block?.kind).toBe("text");
    expect(block?.body).toEqual({ kind: "text", text: "Read this first." });
  });

  it("reads a heading from its label and sets the level", () => {
    const block = readInfoBlock({ ...BASE, inputType: "info_heading_2", label: "About you", subtext: "Used for the file." });
    expect(block).toMatchObject({ kind: "heading", level: 2, title: "About you", body: { kind: "text", text: "Used for the file." } });
  });

  it("escapes markup in a heading title as plain text", () => {
    const block = readInfoBlock({ ...BASE, inputType: "info_heading_1", label: "<b>Bold</b> & more" });
    expect(block?.title).toBe("Bold & more");
  });

  it("accepts an https image and refuses a javascript address", () => {
    expect(readInfoBlock({ ...BASE, inputType: "info_image", placeholder: "https://example.test/a.png", subtext: "Caption" })).toMatchObject({
      kind: "image",
      url: "https://example.test/a.png",
      invalidUrl: false,
    });
    expect(readInfoBlock({ ...BASE, inputType: "info_image", placeholder: "javascript:alert(1)" })).toMatchObject({ url: null, invalidUrl: true });
  });

  it("refuses a plain http image, a protocol-relative image and an image with credentials", () => {
    for (const placeholder of ["http://example.test/a.png", "//example.test/a.png", "https://user:pw@example.test/a.png"]) {
      expect(readInfoBlock({ ...BASE, inputType: "info_image", placeholder })?.url).toBeNull();
    }
  });

  it("accepts an http or https link and refuses others", () => {
    expect(readInfoBlock({ ...BASE, inputType: "info_url", placeholder: "http://example.test/", subtext: "Visit" })).toMatchObject({
      kind: "link",
      url: "http://example.test/",
      title: "Visit",
    });
    expect(readInfoBlock({ ...BASE, inputType: "info_url", placeholder: "data:text/html,x" })?.url).toBeNull();
  });

  it("keeps an info_faq as a text block with no body (FAQ is read elsewhere)", () => {
    expect(readInfoBlock({ ...BASE, inputType: "info_faq", subtext: "Questions" })).toMatchObject({ kind: "text", body: null });
  });

  it("reads an HTML block as html", () => {
    expect(readInfoBlock({ ...BASE, type: "HTML", inputType: null, subtext: "<table><tr><td>a</td></tr></table>" })?.body?.kind).toBe("html");
  });

  it("keeps each padding side in 0 to 80 and drops the rest", () => {
    const block = readInfoBlock({
      ...BASE,
      validation: { infoPaddingTopPx: 81, infoPaddingRightPx: 12, infoPaddingBottomPx: 4, infoPaddingLeftPx: null },
    });
    expect(block?.padding).toEqual({ top: null, right: 12, bottom: 4, left: null });
  });

  it("makes a bare block without padding zero padding and no tint", () => {
    const block = readInfoBlock({ ...BASE, validation: { infoBareStyle: true, infoBackgroundColor: "#e0f2fe" } });
    expect(block).toMatchObject({ bare: true, tint: null, padding: { top: 0, right: 0, bottom: 0, left: 0 } });
  });

  it("maps a tinted, non-bare block to a token tint", () => {
    const block = readInfoBlock({ ...BASE, inputType: "info_text", validation: { infoBackgroundColor: "#e0f2fe" } });
    expect(block).toMatchObject({ bare: false, tint: "blue" });
  });
});
