import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResponseAnswerValue } from "./ResponseAnswerValue";

const PNG_DATA = "data:image/png;base64,iVBORw0KGgo=";
const SIGNATURE = { key: "sign", label: 'Sign "here"', type: "SIGNATURE" as const };
const NAME = { key: "name", label: "Name", type: "SHORT_TEXT" as const };

describe("ResponseAnswerValue", () => {
  it("shows a drawn PNG signature as an image with alt text, and the data URL only in the src", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value={PNG_DATA} fields={[SIGNATURE]} />);
    expect(html).toContain("<img");
    expect(html).toContain('src="' + PNG_DATA + '"');
    expect(html).toContain("Signature of the person who filled in the form:");
    expect(html.split("iVBORw0KGgo=").length - 1).toBe(1);
  });

  it("escapes a quote in the label inside alt", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value={PNG_DATA} fields={[SIGNATURE]} />);
    expect(html).toContain("&quot;here&quot;");
  });

  it("shows a JPEG signature as an image", () => {
    const html = renderToStaticMarkup(
      <ResponseAnswerValue field={SIGNATURE} value={"data:image/jpeg;base64,/9j/4AAQ"} fields={[SIGNATURE]} />,
    );
    expect(html).toContain("<img");
  });

  it("shows a typed signature name as text", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value="Kopi Lane" fields={[SIGNATURE]} />);
    expect(html).not.toContain("<img");
    expect(html).toContain("Kopi Lane");
  });

  it("shows a WebP signature as a sentence, never as the raw data", () => {
    const html = renderToStaticMarkup(
      <ResponseAnswerValue field={SIGNATURE} value="data:image/webp;base64,UklGRg==" fields={[SIGNATURE]} />,
    );
    expect(html).not.toContain("<img");
    expect(html).not.toContain("UklGRg==");
  });

  it("shows a text answer as text", () => {
    expect(renderToStaticMarkup(<ResponseAnswerValue field={NAME} value="Kopi Lane" fields={[NAME]} />)).toContain("Kopi Lane");
  });

  it("renders nothing for an empty signature field", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value={null} fields={[SIGNATURE]} />);
    expect(html).not.toContain("<img");
  });
});
