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
    expect(render([{ periodProvisional: true }])).toContain("was due 1 Oct 2026 · Check the financial period");
  });

  it("gives an overdue deadline its date, in red", () => {
    const html = render([{ periodProvisional: false, dueDay: "2026-11-30" }]);
    expect(html).toMatch(/<span class="due-late"> · next [^<]*was due 30 Nov 2026<\/span>/);
  });

  it("does not colour a deadline that is not late", () => {
    expect(render([{ timing: "PENDING", dueDay: "2026-12-31" }])).not.toContain("due-late");
  });

  it("ends a deadline the client files with that step, when it is not late", () => {
    const text = nextDeadlineText({ ruleCode: null, ruleName: "Annual return", timing: "PENDING", dueDay: "2026-12-31", filingResponsibility: "CLIENT" });
    expect(text.endsWith(" · Confirm filed")).toBe(true);
  });
});
