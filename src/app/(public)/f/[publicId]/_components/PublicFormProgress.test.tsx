import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormProgress } from "./PublicFormProgress";

describe("PublicFormProgress", () => {
  it("renders nothing for a single page", () => {
    expect(renderToStaticMarkup(<PublicFormProgress position={1} total={1} />)).toBe("");
  });

  it("says the page and gives the bar its value", () => {
    const out = renderToStaticMarkup(<PublicFormProgress position={1} total={3} />);
    expect(out).toContain("Page 1 of 3");
    expect(out).toContain('role="status"');
    expect(out).toContain('aria-valuenow="33"');
    expect(out).toContain("Form progress");
  });

  it("shows the page title as a heading", () => {
    const out = renderToStaticMarkup(<PublicFormProgress position={2} total={3} title="About you" />);
    expect(out).toContain("<h2");
    expect(out).toContain("About you");
  });

  it("the last step of three is 100 percent", () => {
    const out = renderToStaticMarkup(<PublicFormProgress position={3} total={3} />);
    expect(out).toContain('aria-valuenow="100"');
  });
});
