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
    const html = renderToStaticMarkup(<CountrySelect name="nationality" defaultValue="Malaysia" />);
    expect(html).toMatch(/<option value="Malaysia" selected="">/);
    expect(html).not.toContain("country-note");
  });
  it("keeps an old free-text value as a labelled option instead of dropping it", () => {
    const html = renderToStaticMarkup(<CountrySelect name="nationality" defaultValue="Singaporean" />);
    expect(html).toMatch(/<option value="Singaporean" selected="">Singaporean \(old entry\)<\/option>/);
    expect(html).not.toContain("old entry, choose");
    const noteId = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(noteId).toBeTruthy();
    expect(html).toContain('<span id="' + noteId + '" class="foot-note country-note" aria-hidden="true">Choose a country to replace the old entry.</span>');
  });
});
