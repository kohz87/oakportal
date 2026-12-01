import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CountrySelect } from "./CountrySelect";

describe("CountrySelect", () => {
  it("starts on Not recorded and offers countries, not nationalities", () => {
    const html = renderToStaticMarkup(<CountrySelect name="nationality" />);
    expect(html).toContain("Not recorded");
    expect(html).toContain("<option value=\"Singapore\">Singapore</option>");
    expect(html).not.toContain("Singaporean");
  });
  it("keeps a saved country selected", () => {
    expect(renderToStaticMarkup(<CountrySelect name="nationality" defaultValue="Malaysia" />)).toMatch(/<option value="Malaysia" selected="">/);
  });
  it("keeps an old free-text value as a labelled option instead of dropping it", () => {
    const html = renderToStaticMarkup(<CountrySelect name="nationality" defaultValue="Singaporean" />);
    expect(html).toContain("Singaporean (old entry, choose a country)");
  });
});
