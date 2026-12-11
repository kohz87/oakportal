import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { OverviewData } from "./load-overview-data";
import { SummaryServicesCard } from "./SummaryServicesCard";
import { nextDeadlineText } from "./next-deadline-text";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

function render(deadlines: Record<string, unknown>[]): string {
  const data = {
    services: [{ id: "s1", serviceName: "Secretarial", familyName: "Corporate", status: "ACTIVE" }],
    fees: [],
    deadlines: deadlines.map((row) => ({ serviceName: "Secretarial", ruleCode: null, ruleName: "Annual return", timing: "OVERDUE", dueDay: "2026-10-01", ...row })),
  } as unknown as OverviewData;
  return renderToStaticMarkup(<SummaryServicesCard data={data} />);
}

describe("service next deadline text", () => {
  it("names the next step after an overdue deadline whose period is not confirmed", () => {
    expect(render([{ periodProvisional: true }])).toContain("overdue · Check the financial period");
  });

  it("shows a clean overdue deadline with nothing after the word overdue", () => {
    const html = render([{ periodProvisional: false }]);
    expect(html).toContain("overdue");
    expect(html).not.toMatch(/overdue\s*·/);
  });

  it("ends a deadline the client files with that step, when it is not late", () => {
    const text = nextDeadlineText({ ruleCode: null, ruleName: "Annual return", timing: "PENDING", dueDay: "2026-12-31", filingResponsibility: "CLIENT" });
    expect(text.endsWith(" · The client files this")).toBe(true);
  });
});
