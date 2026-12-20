import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FaqSettingsFields } from "./FaqSettingsFields";

const faq = { defaultState: "collapsed" as const, search: true, mainToggle: false, mainExpanded: false, items: [] };

describe("FaqSettingsFields", () => {
  it("shows the default state with all three choices, search and the main header toggle", () => {
    const html = renderToStaticMarkup(<FaqSettingsFields faq={faq} update={() => {}} />);
    expect(html).toContain("All closed");
    expect(html).toContain("All open");
    expect(html).toContain("First item open");
    expect(html).toContain("Show search");
    expect(html).toContain("Hide behind main header");
  });

  it("shows the main header open setting only when hiding behind the main header", () => {
    const off = renderToStaticMarkup(<FaqSettingsFields faq={faq} update={() => {}} />);
    expect(off).not.toContain("Main header open by default");
    const on = renderToStaticMarkup(<FaqSettingsFields faq={{ ...faq, mainToggle: true }} update={() => {}} />);
    expect(on).toContain("Main header open by default");
  });
});
