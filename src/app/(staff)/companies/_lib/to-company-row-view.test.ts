import { describe, expect, it } from "vitest";
import type { CompanyListRow } from "../_components/CompanyTable";
import { toCompanyRowView } from "./to-company-row-view";

const BASE = { id: "c1", name: "Kopi Lane Holdings", paidUpCapitalCents: null, paidUpCapitalCurrency: "SGD", issuedCapitalCents: null, issuedCapitalCurrency: "SGD", incorporationDate: null } as unknown as CompanyListRow;

describe("toCompanyRowView", () => {
  it("shows a dash when no capital is recorded", () => {
    expect(toCompanyRowView(BASE).paidUpCapital).toBe("—");
  });
  it("shows the issued capital and the incorporation date", () => {
    const view = toCompanyRowView({ ...BASE, issuedCapitalCents: 250000, incorporationDate: "2013-11-27T00:00:00.000Z" });
    expect(view.issuedCapital).toBe("S$2,500.00");
    expect(view.incorporated).toBe("27 Nov 2013");
    expect(toCompanyRowView(BASE).incorporated).toBe("—");
  });
  it("formats the capital in its currency", () => {
    expect(toCompanyRowView({ ...BASE, paidUpCapitalCents: 100000 }).paidUpCapital).toBe("S$1,000.00");
    expect(toCompanyRowView({ ...BASE, paidUpCapitalCents: 5000, paidUpCapitalCurrency: "USD" }).paidUpCapital).toBe("USD 50.00");
  });
});
