import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/lib/contacts/countries";
import { contactFromAnswers } from "./contact-from-answers";
import { countryOfAnswer } from "./country-of-answer";

const ask = (key: string, mapTo: string | null, extra: object = {}) => ({ key, type: "SHORT_TEXT" as const, label: key, inputType: null, options: mapTo ? { mapTo } : null, ...extra });
const read = (fields: ReturnType<typeof ask>[], answers: Record<string, unknown>, more: { respondentName?: string; idNumber?: string } = {}) =>
  contactFromAnswers({ fields, answers, respondentName: more.respondentName ?? null, respondentEmail: "zz@example.test", idNumber: more.idNumber ?? null });

describe("a contact from the answers of a form", () => {
  it("takes a person's details by what each question fills in, with the ID number only as its mask", () => {
    const found = read(
      [ask("a", "contact.fullName"), ask("b", "contact.nationality"), ask("c", "contact.idNumber"), ask("Mobile number", null), ask("e", "contact.dateOfBirth"), ask("f", "contact.gender"), ask("g", "contact.fullAddress")],
      { a: " ZZ Tan Mei ", b: "Singaporean", c: { masked: "S••••567D", encrypted: "zz-secret" }, "Mobile number": "+65 8000 0000", e: "1990-12-31", f: "Female", g: "1 ZZ Road" },
      { respondentName: "ZZ Somebody", idNumber: "S1234567D" },
    );
    expect(found).toEqual({
      contactType: "INDIVIDUAL", fullName: "ZZ Tan Mei", nationality: "Singapore", identificationType: "NRIC", idNumberMasked: "S••••567D", uen: "", email: "zz@example.test", phone: "+65 8000 0000",
      extras: { gender: "FEMALE", dateOfBirth: "1990-12-31", fullAddress: "1 ZZ Road" }, notTaken: [],
    });
    expect(JSON.stringify(found)).not.toMatch(/S1234567D|zz-secret/);
  });

  it("takes a company when only a corporate name was given, with its UEN in the open", () => {
    const found = read([ask("a", "contact.corporateName"), ask("b", "contact.corporateUen"), ask("c", "contact.dateOfBirth")], { a: "ZZ Holdings", b: "202600001Z", c: "1990-12-31" });
    expect(found).toMatchObject({ contactType: "CORPORATE", fullName: "ZZ Holdings", identificationType: "UEN", uen: "202600001Z", idNumberMasked: "", extras: {} });
  });

  it("falls back on who sent it, but never on the company's name", () => {
    expect(read([], {}, { respondentName: "ZZ Sender" }).fullName).toBe("ZZ Sender");
    expect(read([ask("a", "company.name")], { a: "ZZ Pte. Ltd." }, { respondentName: "ZZ Pte. Ltd." }).fullName).toBe("");
  });

  it("names what it could not take instead of guessing", () => {
    const found = read([ask("a", "contact.nationality"), ask("b", "contact.dateOfBirth"), ask("c", "contact.idNumber")], { a: "Korean", b: "31 Dec", c: { masked: "••••", encrypted: "zz" } }, { idNumber: "E99" });
    expect(found).toMatchObject({ nationality: "", identificationType: "", extras: {}, notTaken: ["Nationality: Korean", "Date of birth: 31 Dec"] });
  });

  it("says so when the ID number cannot be read, and shows no mask for it", () => {
    expect(read([ask("c", "contact.idNumber")], { c: { masked: "S••••567D", encrypted: "zz" } })).toMatchObject({ idNumberMasked: "", notTaken: ["ID number: it could not be read"] });
  });

  it("knows a country by its name or its people, always as the list has it", () => {
    expect(["singapore", "Malaysian", "Korean"].map(countryOfAnswer)).toEqual(["Singapore", "Malaysia", null]);
    for (const people of ["American", "British", "Chinese", "Filipino", "French", "German", "Indian", "Indonesian", "Japanese", "Thai", "Vietnamese", "Australian"]) expect(COUNTRIES, people).toContain(countryOfAnswer(people));
  });
});
