import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import type { CompanyView } from "./company-view";
import { SummaryShareCapitalCard } from "./SummaryShareCapitalCard";

// A made-up company with the given paid-up capital and share lines (BigInt counts arrive as strings).
function view(paidUpCapitalCents: number | null, lines: { shareClass: string; numberOfShares: string; isTreasury?: boolean }[]): CompanyView {
  return {
    company: { paidUpCapitalCents, paidUpCapitalCurrency: "SGD" },
    shareCapital: lines.map((line, index) => ({ id: "sc" + index, currency: "SGD", isTreasury: false, ...line })),
  } as unknown as CompanyView;
}

describe("SummaryShareCapitalCard", () => {
  it("shows the paid-up capital, the issued shares, the class and the link to the Profile tab", () => {
    const html = renderToStaticMarkup(<SummaryShareCapitalCard companyId="c1" view={view(1000000, [{ shareClass: "ORDINARY", numberOfShares: "1000" }])} />);
    expect(html).toContain("Paid-up capital");
    expect(html).toContain("S$10,000.00");
    expect(html).toContain("Issued shares");
    expect(html).toContain("1,000");
    expect(html).toContain("Ordinary · 1,000 shares · SGD");
    expect(html).toContain('href="/companies/c1?tab=profile&amp;more=1#registers"');
    expect(html).toContain("<dt>Issued shares</dt><dd>1,000</dd>");
  });

  it("names the classes past the third and counts the rest", () => {
    const lines = ["ORDINARY", "PREFERENCE", "A", "B"].map((shareClass) => ({ shareClass, numberOfShares: "1" }));
    expect(renderToStaticMarkup(<SummaryShareCapitalCard companyId="c1" view={view(null, lines)} />)).toContain("+ 1 more");
  });

  it("says no share capital is recorded when there is nothing", () => {
    const html = renderToStaticMarkup(<SummaryShareCapitalCard companyId="c1" view={view(null, [])} />);
    expect(html).toContain("No share capital recorded");
    expect(html).not.toContain("Paid-up capital");
  });

  it("shows the paid-up capital and Not set for the issued shares when there are no lines", () => {
    const html = renderToStaticMarkup(<SummaryShareCapitalCard companyId="c1" view={view(500000, [])} />);
    expect(html).toContain("Paid-up capital");
    expect(html).toContain("S$5,000.00");
    expect(html).toContain("<dt>Issued shares</dt><dd>Not set</dd>");
  });
});
