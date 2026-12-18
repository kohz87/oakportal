import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { OverviewStats } from "./OverviewStats";
import type { OverviewData } from "./load-overview-data";

// The overview figures for one company: its first deadline (when given) and the envelope count.
function render(deadline: Record<string, unknown> | null, counts: Record<string, number> | null = { wait: 2, done: 0 }, extra: Record<string, unknown> = {}): string {
  const data = {
    deadlines: deadline ? [{ ruleCode: null, ruleName: "Annual return", periodKey: null, dueDay: "2026-11-30", timing: "OVERDUE", ...deadline }] : [],
    tasks: null,
    envelopes: counts ? { counts, rows: [] } : null,
    billing: null,
    ...extra,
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

  it("uses the singular Open envelope label for one open envelope", () => {
    const html = render(null, { wait: 1, done: 0 });
    expect(html).toContain('<span class="l">Open envelope</span>');
    expect(html).toContain("No open deadlines");
  });

  it("uses the plural Open envelopes label for two or none", () => {
    expect(render(null, { wait: 2, done: 0 })).toContain('<span class="l">Open envelopes</span>');
    expect(render(null, { wait: 0, done: 0 })).toContain('<span class="l">Open envelopes</span>');
  });

  it("counts only envelopes out for signing, and links to the Signing tab", () => {
    const html = render(null, { wait: 1, done: 3, draft: 4, void: 2, all: 10 });
    expect(html).toContain('<span class="v">1</span>');
    expect(html).toContain("3 completed");
    expect(html).toContain('href="/companies/c1?tab=signing"');
  });

  it("takes the completed count from the list's own count, not from the first page of rows", () => {
    expect(render(null, { wait: 0, done: 60 })).toContain("60 completed");
  });

  it("shows a dash and no completed text without envelope access", () => {
    const html = render(null, null);
    expect(html).not.toContain("completed");
    expect(html).toContain('<span class="v">—</span>');
  });

  it("opens the company's Tasks tab from Open tasks", () => {
    const html = render(null, { wait: 0, done: 0 }, { tasks: { open: 3, rows: [] } });
    expect(html).toContain('href="/companies/c1?tab=tasks"');
    expect(html).toContain('<span class="v">3</span>');
  });

  it("totals only the open billing", () => {
    const rows = [
      { status: "OPEN", amountCents: 500 },
      { status: "OPEN", amountCents: 400 },
      { status: "BILLED", amountCents: 900 },
    ];
    const html = render(null, { wait: 0, done: 0 }, { billing: rows });
    expect(html).toContain("S$9.00");
    expect(html).toContain("2 open occurrences");
  });
});
