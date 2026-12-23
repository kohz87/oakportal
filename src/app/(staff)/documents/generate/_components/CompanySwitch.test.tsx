import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompanySwitch } from "./CompanySwitch";

const show = (companies: { id: string; name: string; blanks: number | null }[], companyId: string) => renderToStaticMarkup(<CompanySwitch companies={companies} companyId={companyId} onCompany={() => undefined} />);
const companies = [{ id: "a", name: "ZZ One", blanks: 3 }, { id: "b", name: "ZZ Two", blanks: 0 }, { id: "c", name: "ZZ Three", blanks: null }];

describe("the list of the batch's companies", () => {
  it("says in words how each stands, with a dot for the one that is shown", () => {
    expect(show(companies, "b")).toMatch(/doc-pick doc-pick-done"><select[^>]*aria-label="Company"/);
    expect(show(companies, "a")).toContain("doc-pick doc-pick-open");
    for (const words of ["ZZ One · 3 blanks", "ZZ Two · ✓ Complete", "ZZ Three<"]) expect(show(companies, "b")).toContain(words);
  });

  it("is not there for one company", () => {
    expect(show(companies.slice(0, 1), "a")).toBe("");
  });
});
