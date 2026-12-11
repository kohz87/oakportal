import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AcraTable, type AcraRow } from "./AcraTable";

vi.mock("next/navigation", () => ({ usePathname: () => "/acra", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {}, replace() {} }) }));

const short: AcraRow = {
  uen: "200000001A",
  entityName: "Made Up One Pte. Ltd.",
  entityType: "Local company",
  entityStatus: "Live Company",
  registrationIncorporateDate: "2020-01-02",
  primarySsic: "",
  href: "/acra?add=200000001A",
};

const long: AcraRow = {
  uen: "200000002B",
  entityName: "A Much Longer Made Up Entity Name For Width Testing Private Limited",
  entityType: "Business",
  entityStatus: "Ceased",
  registrationIncorporateDate: null,
  primarySsic: "",
  href: "/acra?add=200000002B",
};

const colgroup = (html: string) => html.match(/<colgroup>.*?<\/colgroup>/)?.[0];

describe("AcraTable", () => {
  it("keeps the same column widths whatever the search returns", () => {
    const first = renderToStaticMarkup(<AcraTable rows={[short]} search={null} emptyText="None" />);
    const second = renderToStaticMarkup(<AcraTable rows={[long]} search={null} emptyText="None" />);
    expect(colgroup(first)).toBeDefined();
    expect(colgroup(first)).toContain("--col-w");
    expect(colgroup(second)).toBe(colgroup(first));
    expect(first).toContain('class="t cols-fixed"');
  });
});
