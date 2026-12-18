import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompanyEditComplianceCard } from "./CompanyEditComplianceCard";
import type { CompanyEditDefaults } from "../_lib/company-types";

vi.mock("../actions/search-ssic-action", () => ({ searchSsicAction: vi.fn(async () => []) }));

const values = {
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: "2020-07-01",
  fye: "12-31",
  firstFyeYear: "2020",
  firstFyeYearOriginal: "2020",
} as CompanyEditDefaults;

describe("CompanyEditComplianceCard", () => {
  const html = renderToStaticMarkup(<CompanyEditComplianceCard values={values} errors={undefined} originalFye="12-31" />);

  it("lists the fields in order", () => {
    const order = ["Entity type", "Incorporated date", "Status", "Financial year end", "First financial year end (year)"].map((label) => html.indexOf(label));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("takes the first year as a four-digit number box", () => {
    expect(html).toContain('name="firstFyeYear"');
    expect(html).toContain('maxLength="4"');
    expect(html).toContain("Changing it confirms the first financial period.");
  });
});
