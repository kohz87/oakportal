import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DefaultSourceCard } from "./DefaultSourceCard";

describe("DefaultSourceCard", () => {
  it("says Not in use once, for the source that is not the default", () => {
    const markup = renderToStaticMarkup(<DefaultSourceCard />);
    const visible = markup.replace(/<[^>]*>/g, " ");
    expect(visible.split("Not in use").length - 1).toBe(1);
  });

  it("gives the plain detail for both sources without a stray Not in use after it", () => {
    const markup = renderToStaticMarkup(<DefaultSourceCard />);
    expect(markup).toContain("More precise for specific dates");
    expect(markup).toContain("End-of-month rates from MAS");
    expect(markup).not.toContain("More precise for specific dates. Not in use");
    expect(markup).not.toContain("End-of-month rates from MAS. Not in use");
  });
});
