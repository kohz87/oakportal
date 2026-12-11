import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { OverviewStats } from "./OverviewStats";
import type { OverviewData } from "./load-overview-data";

// The overview figures for one company: its first deadline (when given) and the envelope count.
function render(deadline: Record<string, unknown> | null, total = 2): string {
  const data = {
    deadlines: deadline ? [{ ruleCode: null, ruleName: "Annual return", periodKey: null, dueDay: "2026-11-30", timing: "OVERDUE", ...deadline }] : [],
    tasks: null,
    envelopes: { total, rows: [] },
    billing: null,
  } as unknown as OverviewData;
  return renderToStaticMarkup(<OverviewStats companyId="c1" data={data} />);
}

// The first tile shows an overdue filing in red, and the envelope label agrees with its count.
describe("OverviewStats", () => {
  it("shows an overdue filing as Overdue filing in red", () => {
    const html = render({});
    expect(html).toContain("Overdue filing");
    expect(html).toContain('class="v red"');
    expect(html).toContain("Annual return · overdue");
    expect(html).not.toContain("Next filing");
  });

  it("shows a filing not yet due as Next filing", () => {
    const html = render({ timing: "PENDING", dueDay: "2026-12-31" });
    expect(html).toContain("Next filing");
    expect(html).not.toContain("Overdue filing");
    expect(html).not.toContain('class="v red"');
    expect(html).not.toContain("· overdue");
  });

  it("names the next step on an overdue filing that is not filing", () => {
    expect(render({ periodProvisional: true })).toContain("overdue · Check the financial period");
  });

  it("uses the singular Envelope label for one envelope", () => {
    const html = render(null, 1);
    expect(html).toContain('<span class="l">Envelope</span>');
    expect(html).toContain("No open deadlines");
  });

  it("uses the plural Envelopes label for two or none", () => {
    expect(render(null, 2)).toContain('<span class="l">Envelopes</span>');
    expect(render(null, 0)).toContain('<span class="l">Envelopes</span>');
  });
});
