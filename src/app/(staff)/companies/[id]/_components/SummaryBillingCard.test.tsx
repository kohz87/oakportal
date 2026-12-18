import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { SummaryBillingCard } from "./SummaryBillingCard";
import type { OverviewData } from "./load-overview-data";

describe("SummaryBillingCard", () => {
  let seq = 0;
  // A made-up billing row as the loader returns it (only the fields the card reads are real).
  const row = (status: "OPEN" | "BILLED", amountCents = 10000) => {
    seq += 1;
    return {
      id: "occ" + seq,
      serviceName: "ZZ UX TEST Service",
      feeDescription: "Monthly fee",
      billingPeriodKey: "2026-01",
      status,
      timing: "PREPAID",
      timingState: status === "OPEN" ? "UPCOMING" : null,
      expectedDate: "2026-02-01",
      billedDate: null,
      amountCents,
      currency: "SGD",
    };
  };
  const render = (billing: unknown[] | null): string =>
    renderToStaticMarkup(<SummaryBillingCard companyId="c1" data={{ billing } as unknown as OverviewData} />);

  it("renders nothing without billing access", () => {
    expect(render(null)).toBe("");
  });

  it("shows four open rows, the total of the open rows and the link to the Billing tab", () => {
    const html = render([row("OPEN"), row("OPEN"), row("OPEN"), row("OPEN"), row("OPEN"), row("BILLED", 90000)]);
    expect(html.split('class="li li-link"').length - 1).toBe(4);
    expect(html).toContain("S$500.00 across 5 open occurrences");
    expect(html).toContain("All billing");
    expect(html).toContain('href="/companies/c1?tab=billing"');
  });

  it("uses the singular for one open occurrence", () => {
    expect(render([row("OPEN")])).toContain("across 1 open occurrence<");
  });

  it("says nothing is open when only billed rows exist", () => {
    const html = render([row("BILLED")]);
    expect(html).toContain("Nothing open to bill");
    expect(html).not.toContain("across");
  });
});
