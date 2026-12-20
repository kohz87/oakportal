import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormTip } from "./PublicFormTip";

const text = { kind: "text" as const, text: "Your full name as on the card" };

describe("PublicFormTip", () => {
  it("renders click mode as a details element that works with script off", () => {
    const html = renderToStaticMarkup(<PublicFormTip id="q1" label="Name" tip={{ content: text, mode: "click", tint: "blue" }} />);
    expect(html).toContain("<details");
    expect(html).toContain("<summary>More information</summary>");
    expect(html).toContain('id="q1-help"');
    expect(html).toContain("pub-tint-blue");
  });

  it("names the tooltip button by the question and points at the help id", () => {
    const html = renderToStaticMarkup(<PublicFormTip id="q1" label="Name" tip={{ content: text, mode: "hover", tint: "grey" }} />);
    expect(html).toContain("More about Name");
    expect(html).toContain('id="q1-help"');
    expect(html).not.toContain("<details");
  });

  it("never puts a stored colour or inline style into the markup", () => {
    const html = renderToStaticMarkup(<PublicFormTip id="q1" label="Name" tip={{ content: text, mode: "click", tint: "violet" }} />);
    expect(html).not.toContain("#");
    expect(html).not.toContain("style=");
  });

  it("shows html help inside the rich block", () => {
    const html = renderToStaticMarkup(
      <PublicFormTip id="q1" label="Name" tip={{ content: { kind: "html", html: "<em>Note</em>" }, mode: "click", tint: "grey" }} />,
    );
    expect(html).toContain("<em>Note</em>");
  });
});
