import { describe, expect, it } from "vitest";
import { idFieldsInTemplate } from "./id-fields-in-template";

const NONE = { content: "", partials: [], controlTags: null };

describe("idFieldsInTemplate", () => {
  it("reads the control tags of a Word template", () => {
    expect(idFieldsInTemplate({ ...NONE, controlTags: ["selectedDirector.identificationNumber", "company.name", "director.identificationNumber", "director.identificationNumber"] })).toEqual([
      "director.identificationNumber",
      "selectedDirector.identificationNumber",
    ]);
  });

  it("finds an app-made template's token in its content", () => {
    expect(idFieldsInTemplate({ ...NONE, content: "<p>{{ officer.idNumber }}</p>" })).toEqual(["officer.idNumber"]);
  });

  it("finds the token in an included partial, and under another alias", () => {
    expect(idFieldsInTemplate({ ...NONE, content: "<p>Hi</p>", partials: ["<p>{{ signer.idNumber}}</p>"] })).toEqual(["officer.idNumber"]);
  });

  it("returns nothing when no ID number is printed", () => {
    expect(idFieldsInTemplate({ ...NONE, content: "<p>{{ company.name }}</p>" })).toEqual([]);
    expect(idFieldsInTemplate({ ...NONE, controlTags: ["company.name"] })).toEqual([]);
  });
});
