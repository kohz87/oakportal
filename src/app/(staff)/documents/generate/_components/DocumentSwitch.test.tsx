import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentSwitch } from "./DocumentSwitch";

const none = () => undefined;
const items = [{ id: "a", name: "ZZ One", blanks: 3 }, { id: "b", name: "ZZ Two", blanks: 0 }, { id: "c", name: "ZZ Three", blanks: null }];
const html = renderToStaticMarkup(<DocumentSwitch companies={items} documents={items} companyId="b" templateId="a" onCompany={none} onDocument={none} />);

describe("the switch between the documents of a batch", () => {
  it("each button has its number of blanks, or a check mark, in words too; one that was not read has neither", () => {
    const tabs = html.slice(html.indexOf('role="tablist"')).split('role="tab"').slice(1);
    expect(tabs[0]).toMatch(/n-orange" aria-hidden="true">3<.*sr-only">3 blanks</);
    expect(tabs[1]).toMatch(/n-green" aria-hidden="true">✓<.*sr-only">complete</);
    expect(tabs[2]).not.toMatch(/n-(orange|green)|complete|blank/);
  });

  it("the lists say it in words, with a dot for the one that is shown", () => {
    expect(html).toMatch(/doc-pick doc-pick-done"><select[^>]*aria-label="Company"/);
    expect(html).toMatch(/doc-pick doc-switch-short doc-pick-open"><select[^>]*aria-label="Document"/);
    for (const words of ["ZZ One · 3 blanks", "ZZ Two · ✓ Complete", "ZZ Three<"]) expect(html).toContain(words);
  });
});
