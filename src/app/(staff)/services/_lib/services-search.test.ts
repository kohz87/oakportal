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
});
