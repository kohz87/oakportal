import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { CapitalSummaryCard } from "./CapitalSummaryCard";
import type { CompanyView } from "./company-view";
import { SummaryShareCapitalCard } from "./SummaryShareCapitalCard";

// A made-up company with two share classes, only the first marked paid up.
const view = {
  company: { financialYearEndDay: 31, financialYearEndMonth: 12, paidUpCapitalCents: 10000, paidUpCapitalCurrency: "SGD", issuedCapitalCents: null },
  shareCapital: [
    { id: "a", shareClass: "ORDINARY", currency: "SGD", numberOfShares: "100", isTreasury: false, isPaidUp: true },
    { id: "b", shareClass: "PREFERENCE", currency: "SGD", numberOfShares: "50", isTreasury: false, isPaidUp: false },
  ],
  charges: [],
} as unknown as CompanyView;

describe("issued shares on the Profile tab and the overview", () => {
  it("show the same number for a company with two share classes", () => {
    const profile = renderToStaticMarkup(<CapitalSummaryCard view={view} moreHref="/x" showMore={false} />);
    const overview = renderToStaticMarkup(<SummaryShareCapitalCard companyId="c1" view={view} />);
    expect(profile).toContain("<dt>Issued shares</dt><dd>150</dd>");
    expect(overview).toContain("<dt>Issued shares</dt><dd>150</dd>");
  });
});
