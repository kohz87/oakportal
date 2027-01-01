import { expect, it } from "vitest";
import { contactSearchDetails } from "./contact-search-details";
import { searchedByText } from "./searched-by-text";

const PERSON = { contactType: "INDIVIDUAL" as const, fullName: "ZZ Tan Mei", corporateName: null, nationality: "Singaporean", dateOfBirth: new Date("1980-01-31"), gender: "FEMALE" as const };

it("searches a person by all that is known, and says so without the date itself", () => {
  const details = contactSearchDetails(PERSON);
  expect(details).toEqual({ name: "ZZ Tan Mei", isEntity: false, country: "Singapore", dateOfBirth: "1980-01-31", gender: "FEMALE" });
  expect(searchedByText(details)).toBe("Searched by name, country (Singapore), date of birth and gender.");
});

it("leaves out what is missing, unclear or can’t be right", () => {
  const details = contactSearchDetails({ ...PERSON, nationality: "ZZ nowhere", dateOfBirth: new Date("2999-01-01"), gender: null });
  expect(details).toMatchObject({ country: null, dateOfBirth: null, gender: null });
  expect(searchedByText(details)).toBe("Searched by name.");
  expect(searchedByText({ ...details, country: "Malaysia" })).toBe("Searched by name and country (Malaysia).");
});

it("searches a company as an entity by its own name only", () => {
  expect(contactSearchDetails({ ...PERSON, contactType: "CORPORATE", corporateName: "ZZ Holdings Pte. Ltd." })).toEqual({ name: "ZZ Holdings Pte. Ltd.", isEntity: true, country: null, dateOfBirth: null, gender: null });
});
