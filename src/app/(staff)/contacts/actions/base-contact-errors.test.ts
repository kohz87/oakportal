import { describe, expect, it } from "vitest";
import { baseContactErrors } from "./base-contact-errors";
import { readContactForm } from "./read-contact-form";

function values(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return readContactForm(data);
}

describe("baseContactErrors", () => {
  it("has nothing to say about a good contact", () => {
    expect(baseContactErrors(values({ contactType: "INDIVIDUAL", fullName: "Mei Ling Tan", nationality: "Singaporean" }))).toEqual({});
  });
  it("names a blank name", () => {
    expect(Object.keys(baseContactErrors(values({ contactType: "INDIVIDUAL", fullName: "" })))).toEqual(["fullName"]);
  });
  it("names an ID number with no ID type", () => {
    expect(Object.keys(baseContactErrors(values({ contactType: "INDIVIDUAL", fullName: "Mei Ling Tan", idNumber: "S1234567D" })))).toContain("identificationType");
  });
});
