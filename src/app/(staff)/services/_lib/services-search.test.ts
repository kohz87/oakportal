import { describe, expect, it } from "vitest";
import { servicesHref } from "./services-href";
import { parseServicesSearch } from "./services-search";

describe("services search", () => {
  it("trims the query and drops blanks", () => {
    expect(parseServicesSearch({ q: "  Harbour  ", service: "" })).toEqual({ q: "Harbour", service: undefined, status: undefined, family: undefined });
  });

  it("reads status and family, and ignores unknown values", () => {
    expect(parseServicesSearch({ status: "paused", family: "Payroll" })).toMatchObject({ status: "paused", family: "Payroll" });
    expect(parseServicesSearch({ status: "all" }).status).toBe("all");
    expect(parseServicesSearch({ status: "active" })).toMatchObject({ status: undefined });
    expect(parseServicesSearch({ status: "bogus" }).status).toBeUndefined();
  });

  it("builds the address and drops empty values and defaults", () => {
    expect(servicesHref({})).toBe("/services");
    expect(servicesHref({ q: "Kopi", service: "s1" }, { service: undefined })).toBe("/services?q=Kopi");
    expect(servicesHref({}, { service: "s1" })).toBe("/services?service=s1");
    expect(servicesHref({ status: "ended" }, { family: "Payroll" })).toBe("/services?status=ended&family=Payroll");
    expect(servicesHref({ status: "ended" }, { status: "active" })).toBe("/services");
  });

  it("reads the column sort, ignores unknown columns, and keeps it in every address", () => {
    expect(parseServicesSearch({ sort: "family", dir: "desc" }).sort).toEqual({ key: "family", dir: "desc" });
    expect(parseServicesSearch({ sort: "family" }).sort).toEqual({ key: "family", dir: "asc" });
    expect(parseServicesSearch({ sort: "billing" }).sort).toBeUndefined();
    expect(parseServicesSearch({}).sort).toBeUndefined();
    expect(servicesHref({ sort: { key: "next", dir: "asc" } }, { service: "s1" })).toBe("/services?sort=next&service=s1");
    expect(servicesHref({ q: "Kopi", sort: { key: "start", dir: "desc" }, page: 2 }, { service: undefined })).toBe("/services?q=Kopi&sort=start&dir=desc&page=2");
    expect(servicesHref({ sort: { key: "status", dir: "asc" }, page: 3 }, { family: "Payroll" })).toBe("/services?family=Payroll&sort=status");
  });

  it("keeps the page when a service opens or closes, and starts at page 1 when the search, status or family changes", () => {
    expect(parseServicesSearch({ page: "3" }).page).toBe(3);
    expect(parseServicesSearch({ page: "x" }).page).toBeUndefined();
    expect(servicesHref({ q: "Kopi", page: 2 }, { service: "s1" })).toBe("/services?q=Kopi&page=2&service=s1");
    expect(servicesHref({ q: "Kopi", page: 2, service: "s1" }, { service: undefined })).toBe("/services?q=Kopi&page=2");
    expect(servicesHref({ q: "Kopi", page: 2 }, { q: undefined })).toBe("/services");
    expect(servicesHref({ page: 2 }, { status: "paused" })).toBe("/services?status=paused");
    expect(servicesHref({ page: 2 }, { family: "Payroll" })).toBe("/services?family=Payroll");
    expect(servicesHref({ page: 2 }, { page: undefined })).toBe("/services");
  });
});
