import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ServicesTab } from "./ServicesTab";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/companies/c1", useRouter: () => ({ push() {}, replace() {} }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/server/client-services/list-client-services", () => ({
  listClientServices: async () => [{ id: "s1", serviceName: "Secretarial", familyName: "Corporate", status: "ACTIVE" }],
}));
vi.mock("@/server/deadlines/list-deadlines", () => ({
  listDeadlines: async () => ({ rows: [{ serviceName: "Secretarial", ruleCode: null, ruleName: "Annual return", timing: "OVERDUE", dueDay: "2026-10-01", filingStatusUnconfirmed: true }] }),
}));
vi.mock("@/server/billing/fee-lines/list-company-fee-lines", () => ({ listCompanyFeeLines: async () => [] }));
vi.mock("../../../_shared/load-service-variant-options", () => ({ loadServiceVariantOptions: async () => [] }));
vi.mock("../../../services/_components/AssignServiceDialog", () => ({ AssignServiceDialog: () => null }));
vi.mock("./FinancialPeriodsCard", () => ({ FinancialPeriodsCard: () => null }));

describe("ServicesTab next deadline", () => {
  it("names the next step after an overdue deadline whose filing status is unknown", async () => {
    const html = renderToStaticMarkup(await ServicesTab({ companyId: "c1", companyName: "Kopi Lane", ctx: {} as never }));
    expect(html).toMatch(/<span class="due-late">[^<]*, was due 1 Oct 2026 · Record or waive<\/span>/);
  });
});
