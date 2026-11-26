import { describe, expect, it } from "vitest";
import { servicesHref } from "./services-href";
import { parseServicesSearch } from "./services-search";

describe("services search", () => {
  it("trims the query and drops blanks", () => {
    expect(parseServicesSearch({ q: "  Harbour  ", service: "" })).toEqual({ q: "Harbour", service: undefined });
  });

  it("builds the address and drops empty values", () => {
    expect(servicesHref({})).toBe("/services");
    expect(servicesHref({ q: "Kopi", service: "s1" }, { service: undefined })).toBe("/services?q=Kopi");
    expect(servicesHref({}, { service: "s1" })).toBe("/services?service=s1");
  });
});
