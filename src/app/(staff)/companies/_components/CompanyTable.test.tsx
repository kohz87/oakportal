import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/companies/c1", useRouter: () => ({ push() {}, replace() {} }), useSearchParams: () => new URLSearchParams() }));
vi.mock("./CompanyBulkBar", () => ({ CompanyBulkBar: () => null }));
vi.mock("./CompanyMoreMenu", () => ({ CompanyMoreMenu: () => null }));

import { COMPANY_COLUMN_WIDTHS } from "../_lib/company-column-widths";
import { CompanyTable, type CompanyListRow } from "./CompanyTable";

const LONG_NAME = "ZZ Very Long Test Holdings (Singapore) Pte. Ltd.";

// One company with a long legal name and a short owner name.
const row = {
  id: "c1",
  name: LONG_NAME,
  uen: "202600001Z",
  stage: "PROSPECT",
  riskRating: "NOT_RATED",
  financialYearEnd: { day: 31, month: 12 },
  ownerName: "ZZ Owner",
  status: "LIVE",
  address: null,
  entityType: "PRIVATE_LIMITED",
  currency: "SGD",
  incorporationDate: "2020-01-01",
  paidUpCapitalCents: null,
  issuedCapitalCents: null,
  officerCount: 0,
  shareholderCount: 0,
} as unknown as CompanyListRow;

// The Companies list gives the legal name the widest column and lets it wrap, so it shows in full.
describe("CompanyTable", () => {
  const html = renderToStaticMarkup(
    <CompanyTable rows={[row]} ownerOptions={[]} canUpdate={false} canDelete={false} search={null} views={null} filters={null} filterLabels={[]} clearHref="/companies" />,
  );

  it("shows the full legal name", () => {
    expect(html).toContain(`<span class="co-name">${LONG_NAME}</span>`);
  });

  it("gives the name its weight against the owner's", () => {
    expect(html).toContain("--col-w:69.767%");
  });

  it("weights the name well above the owner", () => {
    expect(COMPANY_COLUMN_WIDTHS.name).toBeGreaterThan(2 * COMPANY_COLUMN_WIDTHS.ownerName);
  });
});
