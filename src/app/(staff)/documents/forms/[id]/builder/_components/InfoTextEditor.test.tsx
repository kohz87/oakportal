import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InfoTextEditor } from "./InfoTextEditor";

describe("InfoTextEditor toolbar", () => {
  it("has bold, italic, bulleted and numbered list, and link, with accessible names", () => {
    const html = renderToStaticMarkup(<InfoTextEditor value="" onChange={() => {}} label="ZZ label" />);
    for (const name of ['aria-label="Bold"', 'aria-label="Italic"', 'aria-label="List, bulleted"', 'aria-label="1. List, numbered"', 'aria-label="Link"']) {
      expect(html).toContain(name);
    }
  });

  it("offers no heading or quote button", () => {
    const html = renderToStaticMarkup(<InfoTextEditor value="" onChange={() => {}} label="ZZ label" />);
    expect(html).not.toMatch(/aria-label="Heading/);
    expect(html).not.toMatch(/aria-label="Quote/);
  });

  it("names the toolbar with the label it was given", () => {
    const html = renderToStaticMarkup(<InfoTextEditor value="" onChange={() => {}} label="ZZ label" />);
    expect(html).toContain('aria-label="ZZ label: formatting"');
  });
});
