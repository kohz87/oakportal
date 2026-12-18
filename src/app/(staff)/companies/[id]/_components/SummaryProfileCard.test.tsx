import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import type { CompanyView } from "./company-view";
import { SummaryProfileCard } from "./SummaryProfileCard";

describe("SummaryProfileCard", () => {
  // A made-up company. The SSIC and year end fields are passed per test.
  function view(company: Record<string, unknown>): CompanyView {
    return {
      company: { name: "ZZ UX TEST Pte. Ltd.", status: "ACTIVE", incorporationDate: "2025-03-04T00:00:00.000Z", financialYearEndDay: 31, financialYearEndMonth: 12, ...company },
      addresses: [],
      verification: { acra: null, bizfile: null, checked: { acra: true, bizfile: true } },
    } as unknown as CompanyView;
  }

  function render(company: Record<string, unknown>): string {
    return renderToStaticMarkup(<SummaryProfileCard companyId="c1" view={view(company)} periods={[]} />);
  }

  it("shows First FYE directly after Incorporated", () => {
    const html = render({});
    expect(html.indexOf("Incorporated")).toBeLessThan(html.indexOf("First FYE"));
    expect(html.indexOf("First FYE")).toBeLessThan(html.indexOf("Activity"));
    expect(html).toContain("31 Dec 2025");
  });

  it("shows the end of a stored first period over the derived year end", () => {
    const periods = [{ periodStart: new Date("2025-03-04T00:00:00.000Z"), periodEnd: new Date("2026-06-30T00:00:00.000Z") }];
    const html = renderToStaticMarkup(<SummaryProfileCard companyId="c1" view={view({})} periods={periods} />);
    expect(html).toContain("30 Jun 2026");
    expect(html).not.toContain("31 Dec 2025");
  });

  it("says Not recorded for the first year end when the year end is unknown", () => {
    const html = render({ financialYearEndDay: null, financialYearEndMonth: null });
    expect(html).toContain("First FYE");
    expect(html).toContain("Not recorded");
  });

  it("shows the primary activity with its code and description", () => {
    expect(render({ primarySsicCode: "73100", primarySsicDescription: "Advertising activities" })).toContain("Primary · 73100 Advertising activities");
  });

  it("shows the secondary activity only when one is set", () => {
    const withSecondary = render({
      primarySsicCode: "73100",
      primarySsicDescription: "Advertising activities",
      secondarySsicCode: "47911",
      secondarySsicDescription: "Retail sale of goods",
    });
    expect(withSecondary).toContain("Secondary · 47911 Retail sale of goods");
    expect(render({ primarySsicCode: "73100", primarySsicDescription: "Advertising activities" })).not.toContain("Secondary");
  });

  it("says Not set for the activity when no SSIC code is set", () => {
    const html = render({});
    expect(html).toContain("<dt>Activity</dt><dd>Not set</dd>");
  });

  it("no longer shows paid-up capital, which the Share capital card shows", () => {
    expect(render({ paidUpCapitalCents: 1000000, paidUpCapitalCurrency: "SGD" })).not.toContain("Paid-up capital");
  });
});
