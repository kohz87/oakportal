import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompanyEditForm } from "./CompanyEditForm";
import type { CompanyEditDefaults } from "../_lib/company-types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/companies/c1/edit",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../[id]/actions/rename-company-action", () => ({ renameCompanyAction: vi.fn() }));
vi.mock("../actions/search-ssic-action", () => ({ searchSsicAction: vi.fn(async () => []) }));

const defaults: CompanyEditDefaults = {
  uen: "ZZ0000001A",
  name: "ZZ UX TEST Alpha Pte. Ltd.",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: "2020-07-01",
  primarySsicCode: "62011",
  primarySsicDescription: "Software development",
  secondarySsicCode: "",
  secondarySsicDescription: "",
  fye: "12-31",
  firstFyeYear: "2020",
  firstFyeYearOriginal: "2020",
  addrBlock: "",
  addrStreetName: "",
  addrBuilding: "",
  addrLevel: "",
  addrUnit: "",
  addrCountry: "Singapore",
  addrPostalCode: "",
} as CompanyEditDefaults;

const action = vi.fn(async () => ({}));

describe("CompanyEditForm", () => {
  const html = renderToStaticMarkup(<CompanyEditForm action={action} defaults={defaults} companyId="c1" cancelHref="/companies/c1" />);

  it("has the three cards under their new names and not the old ones", () => {
    expect(html).toContain(">Identity<");
    expect(html).toContain(">Compliance<");
    expect(html).toContain(">Addresses<");
    expect(html).not.toContain("Compliance and capital");
    expect(html).not.toContain("Addresses and activity");
  });

  it("has no owner, paid-up capital or issued shares fields", () => {
    expect(html).not.toContain('name="ownerUserId"');
    expect(html).not.toContain("Paid-up capital");
    expect(html).not.toContain("Issued shares");
  });

  it("shows the UEN read-only and not as a posted field", () => {
    expect(html).toContain("UEN (locked)");
    expect(html).not.toContain('name="uen"');
  });

  it("has one Save changes and one Cancel", () => {
    expect(html.split("Save changes").length - 1).toBe(1);
    expect(html.split(">Cancel<").length - 1).toBe(1);
  });

  it("offers the New button beside the name", () => {
    expect(html).toContain('title="Record a new company name and keep the old one as a former name"');
  });
});
