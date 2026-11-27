import { describe, expect, it } from "vitest";
import type { CompanyListRow } from "../_components/CompanyTable";
import { toCompanyRowView } from "./to-company-row-view";

const BASE = { id: "c1", name: "Kopi Lane Holdings", paidUpCapitalCents: null, paidUpCapitalCurrency: "SGD" } as unknown as CompanyListRow;

describe("toCompanyRowView", () => {
  it("shows a dash when no capital is recorded", () => {
    expect(toCompanyRowView(BASE).paidUpCapital).toBe("—");
  });
  it("formats the capital in its currency", () => {
    expect(toCompanyRowView({ ...BASE, paidUpCapitalCents: 100000 }).paidUpCapital).toBe("S$1,000.00");
    expect(toCompanyRowView({ ...BASE, paidUpCapitalCents: 5000, paidUpCapitalCurrency: "USD" }).paidUpCapital).toBe("USD 50.00");
  });
});
