import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buildAcraRow, type AcraRecord } from "../_lib/build-acra-row";
import { AcraTable } from "./AcraTable";

vi.mock("next/navigation", () => ({ usePathname: () => "/acra", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {}, replace() {} }) }));

const base: AcraRecord = {
  uen: "200000001A",
  entityName: "Made Up One Pte. Ltd.",
  entityType: "Local company",
  entityStatus: "Live Company",
  companyTypeDescription: null,
  registrationIncorporateDate: "2020-01-02",
  accountDueDate: null,
  annualReturnDate: null,
  primarySsicCode: null,
  primarySsicDescription: null,
  secondarySsicCode: null,
  secondarySsicDescription: null,
  address: null,
  postalCode: null,
  block: null,
  streetName: null,
  levelNo: null,
  unitNo: null,
  buildingName: null,
  noOfOfficers: null,
  formerEntityName1: null,
  uenOfAuditFirm1: null,
  dataAsOf: "2026-12-01",
};
const short = buildAcraRow(base, "/acra?add=200000001A");
const long = buildAcraRow({ ...base, uen: "200000002B", entityName: "A Much Longer Made Up Entity Name For Width Testing Private Limited", entityType: "Business", entityStatus: "Ceased", registrationIncorporateDate: null }, "/acra?add=200000002B");

const colgroup = (html: string) => html.match(/<colgroup>.*?<\/colgroup>/)?.[0];
const sort = { current: undefined, baseHref: "/acra?q=made" };

describe("AcraTable", () => {
  it("keeps the same column widths whatever the search returns", () => {
    const first = renderToStaticMarkup(<AcraTable rows={[short]} search={null} sort={sort} emptyText="None" />);
    const second = renderToStaticMarkup(<AcraTable rows={[long]} search={null} sort={sort} emptyText="None" />);
    expect(colgroup(first)).toBeDefined();
    expect(colgroup(first)).toContain("--col-w");
    expect(colgroup(second)).toBe(colgroup(first));
    expect(first).toContain('class="t cols-fixed"');
  });

  it("shows the rows in the order it is given, and its headers sort on the server across pages", () => {
    const html = renderToStaticMarkup(<AcraTable rows={[long, short]} search={null} sort={{ current: { key: "entityStatus", dir: "desc" }, baseHref: "/acra?q=made" }} emptyText="None" />);
    expect(html.indexOf("A Much Longer")).toBeLessThan(html.indexOf("Made Up One"));
    expect(html).toContain("/acra?q=made&amp;sort=uen");
    expect(html).toContain('data-dir="desc"');
  });

  it("starts with the first five columns, and offers the other stored columns and the calculated FYE in the chooser", () => {
    const html = renderToStaticMarkup(<AcraTable rows={[short]} search={null} sort={sort} emptyText="None" />);
    expect(html).toContain("Columns 5/22");
  });
});
