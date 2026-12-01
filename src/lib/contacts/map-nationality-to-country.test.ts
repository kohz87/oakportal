import { describe, expect, it } from "vitest";
import { COUNTRIES } from "./countries";
import { COUNTRY_ALIASES } from "./country-aliases";
import { mapNationalityToCountry } from "./map-nationality-to-country";

describe("mapNationalityToCountry", () => {
  it("maps the words people typed to one country", () => {
    expect(mapNationalityToCountry("Singaporean")).toBe("Singapore");
    expect(mapNationalityToCountry(" singapore  citizen ")).toBe("Singapore");
    expect(mapNationalityToCountry("Chinese")).toBe("China");
    expect(mapNationalityToCountry("UK")).toBe("United Kingdom");
  });
  it("accepts a country name as it is", () => {
    expect(mapNationalityToCountry("malaysia")).toBe("Malaysia");
    expect(mapNationalityToCountry("New Zealand")).toBe("New Zealand");
  });
  it("gives null for blank or unknown text", () => {
    expect(mapNationalityToCountry("")).toBeNull();
    expect(mapNationalityToCountry(null)).toBeNull();
    expect(mapNationalityToCountry("Atlantean")).toBeNull();
  });
  it("only points at countries that are in the list", () => {
    for (const country of Object.keys(COUNTRY_ALIASES)) expect(COUNTRIES).toContain(country);
  });
});
